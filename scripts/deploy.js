const hre = require('hardhat');

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log(`Deploying Guestbook on ${hre.network.name} from ${deployer.address}`);

  const Guestbook = await hre.ethers.getContractFactory('Guestbook');
  const book = await Guestbook.deploy(deployer.address);
  await book.waitForDeployment();

  const address = await book.getAddress();
  console.log('Guestbook deployed to:', address);
  console.log('\n1. Paste this address into CONTRACT_ADDRESS in frontend/index.html');
  console.log('2. Verify on BaseScan:');
  console.log(`   npx hardhat verify --network ${hre.network.name} ${address} ${deployer.address}`);
}

main().catch((err) => { console.error(err); process.exitCode = 1; });
