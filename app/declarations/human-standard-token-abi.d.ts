declare module 'human-standard-token-abi' {
  const abi: ConstructorParameters<
    typeof import('ethers').ethers.utils.Interface
  >[0];
  export default abi;
}
