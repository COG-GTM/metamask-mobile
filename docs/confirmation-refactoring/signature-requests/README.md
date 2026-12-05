# Signature Request Pages

> **Historical proposal.** This page is an upstream MetaMask refactoring plan from 2023. Links pinned to a commit show the code as it was then. The legacy confirmation screens it discusses now live under [`app/components/Views/confirmations/legacy`](../../../app/components/Views/confirmations/legacy) and, like the rest of `app/`, are TypeScript; links to current code below point at this repository.

#### MetaMask mobile support for 5 different signature requests:

1. ETH Sign: ETH sign is disabled by default. It can be enabled from advanced settings.

 <img src="https://github.com/MetaMask/metamask-mobile/blob/signature_request_refactoring_doc/docs/confirmation-refactoring/signature-requests/eth_sign.png?raw=true" width="150"/>

2. Personal Sign

 <img src="https://github.com/MetaMask/metamask-mobile/blob/signature_request_refactoring_doc/docs/confirmation-refactoring/signature-requests/personal_sign.png?raw=true" width="150"/>

3. Sign Typed Data V1

 <img src="https://github.com/MetaMask/metamask-mobile/blob/signature_request_refactoring_doc/docs/confirmation-refactoring/signature-requests/sign_typed_data_v1.png?raw=true" width="150"/>

4. Sign Typed Data V3

 <img src="https://github.com/MetaMask/metamask-mobile/blob/signature_request_refactoring_doc/docs/confirmation-refactoring/signature-requests/sign_typed_data_v3.png?raw=true" width="150"/>

5. Sign Typed Data V4

 <img src="https://github.com/MetaMask/metamask-mobile/blob/signature_request_refactoring_doc/docs/confirmation-refactoring/signature-requests/sign_typed_data_v4.png?raw=true" width="150"/>

### Current flow of Signature Request:

<img src="https://github.com/MetaMask/metamask-mobile/blob/signature_request_refactoring_doc/docs/confirmation-refactoring/signature-requests/signature_request_flow.png?raw=true"/>

1. (Today `RPCMethodMiddleware` routes `personal_sign` and `eth_signTypedData*` to `SignatureController` from `@metamask/signature-controller`; the message managers below describe the flow when this proposal was written.) RPC request coming from DAPP is handled by [Message Managers](https://github.com/MetaMask/core/tree/main/packages/message-manager) defined in [@metamask/core](https://github.com/MetaMask/core)

   - ETH Signature requests are handled by [MessageManager](https://github.com/MetaMask/core/blob/main/packages/message-manager/src/MessageManager.ts)
   - Personal Message Signature requests are handled by [PersonalMessageManager](https://github.com/MetaMask/core/blob/main/packages/message-manager/src/PersonalMessageManager.ts)
   - Typed Message Signature requests are handled by [TypedMessageManager](https://github.com/MetaMask/core/blob/main/packages/message-manager/src/TypedMessageManager.ts)

2. When this was written, `RootRPCMethodsUI` had event listeners for new un-approved messages that opened the signature modal. It no longer does: today [SignatureApproval](../../../app/components/Approvals/SignatureApproval/SignatureApproval.tsx) reads the pending approval request (`useApprovalRequest`) and renders [SignatureRequest/Root](../../../app/components/Views/confirmations/legacy/components/SignatureRequest/Root), which picks `PersonalSign` or `TypedSign` (the original `MessageSign` has been removed). When the signature redesign is on (the default), `SignatureRequest/Root` renders nothing and [ConfirmRoot](../../../app/components/Views/confirmations/components/confirm/confirm-root.tsx) opens the redesigned confirmation instead.

   - [PersonalSign](../../../app/components/Views/confirmations/legacy/components/PersonalSign)
   - [TypedSign](../../../app/components/Views/confirmations/legacy/components/TypedSign)

3. Both remaining Signature Request components use [SignatureRequest](../../../app/components/Views/confirmations/legacy/components/SignatureRequest) child component to render the page.

### Proposed Refactoring / Code Cleanup:

1. [RootRPCMethodsUI](../../../app/components/Nav/Main/RootRPCMethodsUI.tsx): All Signature request related code from here should all be moved to a component `/app/components/Nav/UI/SignatureRequestBase`. This component will have events listeners for `un-approved messages` and render modal appropriately. `SignatureRequestBase` can be imported in `RootRPCMethodsUI`.
2. Signature Request Components - MessageSign (since removed), [PersonalSign](../../../app/components/Views/confirmations/legacy/components/PersonalSign), [TypedSign](../../../app/components/Views/confirmations/legacy/components/TypedSign). The 3 components have a lot of code duplication:
   - `showWalletConnectNotification` this function is duplicated in 3 components. It can be moved to [SignatureRequest](../../../app/components/Views/confirmations/legacy/components/SignatureRequest)
     Additionally this is partially duplicated at many places in the app and should be moved to a re-usable utility function.
   - Methods `signMessage`, `rejectMessage`, `cancelSignature`, `confirmSignature` are also duplicated at 3 places. These should be moved to [SignatureRequest](../../../app/components/Views/confirmations/legacy/components/SignatureRequest)
   - The logic to conditionally show expanded message in MessageSign (since removed) can also be moved to [SignatureRequest](../../../app/components/Views/confirmations/legacy/components/SignatureRequest)

Creating functional react components using TypeScript and adding unit test coverage is a requirement or all of this component refactoring.
