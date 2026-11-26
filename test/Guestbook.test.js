const { expect } = require('chai');
const { ethers } = require('hardhat');
const { time } = require('@nomicfoundation/hardhat-network-helpers');

describe('Guestbook', () => {
  let book, owner, alice, bob;

  beforeEach(async () => {
    [owner, alice, bob] = await ethers.getSigners();
    book = await (await ethers.getContractFactory('Guestbook')).deploy(owner.address);
  });

  it('starts empty', async () => {
    expect(await book.totalEntries()).to.equal(0n);
    expect(await book.getEntries(0, 10)).to.have.length(0);
  });

  it('stores a signed message and emits an event', async () => {
    await expect(book.connect(alice).sign('Hello Base!'))
      .to.emit(book, 'Signed').withArgs(alice.address, 0n, 'Hello Base!');
    const [entry] = await book.getEntries(0, 10);
    expect(entry.author).to.equal(alice.address);
    expect(entry.message).to.equal('Hello Base!');
    expect(entry.hidden).to.equal(false);
    expect(await book.totalEntries()).to.equal(1n);
  });

  it('rejects an empty message', async () => {
    await expect(book.sign('')).to.be.revertedWithCustomError(book, 'EmptyMessage');
  });

  it('accepts exactly 140 bytes and rejects 141', async () => {
    await book.connect(alice).sign('a'.repeat(140));
    await expect(book.connect(bob).sign('a'.repeat(141)))
      .to.be.revertedWithCustomError(book, 'MessageTooLong').withArgs(141n, 140n);
  });

  it('counts length in bytes, not characters', async () => {
    // Each of these characters is 3 bytes in UTF-8, so 47 of them = 141 bytes.
    await expect(book.sign('€'.repeat(47))).to.be.revertedWithCustomError(book, 'MessageTooLong');
    await book.sign('€'.repeat(46));
  });

  it('enforces a per-address cooldown', async () => {
    await book.connect(alice).sign('one');
    await expect(book.connect(alice).sign('two')).to.be.revertedWithCustomError(book, 'TooSoon');
    await book.connect(bob).sign('different address is fine');
    await time.increase(61);
    await book.connect(alice).sign('two');
    expect(await book.totalEntries()).to.equal(3n);
  });

  it('pages through entries oldest first', async () => {
    const signers = await ethers.getSigners();
    for (let i = 0; i < 5; i++) await book.connect(signers[i]).sign('msg ' + i);
    const page = await book.getEntries(1, 2);
    expect(page.map((e) => e.message)).to.deep.equal(['msg 1', 'msg 2']);
    const tail = await book.getEntries(3, 100);          // limit larger than what is left
    expect(tail.map((e) => e.message)).to.deep.equal(['msg 3', 'msg 4']);
    expect(await book.getEntries(5, 10)).to.have.length(0); // offset past the end
  });

  it('lets only the owner hide an entry', async () => {
    await book.connect(alice).sign('rude message');
    await expect(book.connect(alice).setHidden(0, true))
      .to.be.revertedWithCustomError(book, 'OwnableUnauthorizedAccount');
    await expect(book.setHidden(0, true)).to.emit(book, 'HiddenChanged').withArgs(0n, true);
    expect((await book.getEntries(0, 1))[0].hidden).to.equal(true);
    await book.setHidden(0, false);
    expect((await book.getEntries(0, 1))[0].hidden).to.equal(false);
  });

  it('cannot hide an entry that does not exist', async () => {
    await expect(book.setHidden(7, true)).to.be.revertedWithCustomError(book, 'NoSuchEntry');
  });
});
