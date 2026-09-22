# Refunds | PayU Europe Developer Guide

Source: https://developers.payu.com/europe/docs/payment-flows/refunds/

With the PayU, you can easily process refunds for payments that have been successfully completed. When a refund is initiated, the system ensures a efficient transfer of the refunded amount directly to the buyer's account.

## Creating a Refund

In PayU, you can refund transactions in two ways: full and partial.

To initiate a refund, make a **POST** request to the `/api/v2_1/orders/{orderId}/refunds` endpoint.

Helpful informations

You can also refund transactions from the management panel. Just find the transaction in the transaction list and use the **Refund** action in the **Action** column.

---

For PayU | Pay later payment method funds are transferred to a credit provider.

---

Specify prices using the **lowest currency unit**. For instance, in the case of PLN (Polish Złoty), the lowest currency unit is the penny, which equals 1/100 PLN. Therefore, if the price is 1000 in the lowest currency unit, it would be equivalent to 10 PLN. However, HUF (Hungarian Forint) is an exception to this rule. For HUF, you should multiply the amount by 100.

### Full Refund

A full refund is exactly as it sounds - a refund of the entire amount of the transaction. If you don't specify the refund `amount` in your refund request, the system will automatically handle it as a **full** refund.

Full Refund Request Example

```
curl -X POST https://secure.payu.com/api/v2_1/orders/H9LL64F37H160126GUEST000P01/refunds \



-H "Content-Type: application/json" \



-H "Authorization: Bearer 3e5cac39-7e38-4139-8fd6-30adc06a61bd" \



-d '{



"refund": {



"description": "Refund"



}



}'
```

For details on parameters, please refer to Create a Refund section in the PayU API Reference.

### Partial Refund

When processing partial refunds in PayU, you must explicitly specify the `amount` parameter in your refund request. Always ensure that the amount is specified in the lowest unit of the currency used for the initial order.

For example, in Poland (PLN), the lowest currency unit is the penny, which equals 1/100 PLN. So, for a partial refund of 10 PLN, you should specify the `amount` as 1000 (representing 1000 pennies).

You can send several partial refund requests for each single order. **The total value of the requests must not exceed the order value**.

You can also execute multiple partial refunds simultaneously. To achieve this, you need to include the `extRefundId` parameter in your refund request. However, if partial refunds won't be performed more than once per second, the `extRefundId` parameter is not mandatory.

Partial Refund Request Example

```
curl -X POST https://secure.payu.com/api/v2_1/orders/H9LL64F37H160126GUEST000P01/refunds \



-H "Content-Type: application/json" \



-H "Authorization: Bearer 3e5cac39-7e38-4139-8fd6-30adc06a61bd" \



-d '{



"refund": {



"description": "Refund",



"amount": 1000



}



}'
```

For details on parameters, please refer to Create a Refund section in the PayU API Reference.

As soon as the PayU system receives a request, it will confirm this fact with a message containing a relevant status.

### Refund Response

Accepted request will be confirmed by a response with containing appropriate status.

* SUCCESS
* ERROR

Response Example for Successfully Created Refund

```
{



"orderId": "ZXWZ53KQQM200702GUEST000P01",



"refund": {



"refundId": "5000009987",



"extRefundId": "20200702091903",



"amount": "21000",



"currencyCode": "PLN",



"description": "5000009987 Refund Accepted",



"creationDateTime": "2020-07-02T09:19:03.896+02:00",



"status": "PENDING",



"statusDateTime": "2020-07-02T09:19:04.013+02:00"



},



"status": {



"statusCode": "SUCCESS",



"statusDesc": "Refund queued for processing"



}



}
```

refundId

Highlighted in the response body is the `refundId` parameter which you can use to retrieve the informations about specific refund.

Response Example for Incorrectly Created Refund

```
{



"status": {



"statusCode": "ERROR_VALUE_MISSING",



"severity": "ERROR",



"code": "8300",



"codeLiteral": "MISSING_REFUND_SECTION",



"statusDesc": "Missing required field"



}



}
```

Note that...

A refund request that has been properly accepted by the PayU system may be cancelled in the management panel.

## Error Codes

The `status` object present in each response indicates the status of the created refund. In the event of incorrectly created refunds, an error response will be triggered, providing information about the issue. Below is a list of possible error codes.

Refund Creation Error Codes

| StatusCode | CodeLiteral | Code | Description |
| --- | --- | --- | --- |
| ERROR\_VALUE\_MISSING | MISSING\_REFUND\_SECTION | 8300 | Request lacks `refund` object. |
| OPENPAYU\_BUSINESS\_ERROR | TRANS\_NOT\_ENDED | 9101 | Transaction has not been finalized. |
| OPENPAYU\_BUSINESS\_ERROR | NO\_BALANCE | 9102 | Lack of funds in account. |
| OPENPAYU\_ERROR\_VALUE\_INVALID | AMOUNT\_TO\_BIG | 9103 | Refund amount exceeds transaction amount. |
| OPENPAYU\_ERROR\_VALUE\_INVALID | AMOUNT\_TO\_SMALL | 9104 | Refund value is too small. |
| OPENPAYU\_BUSINESS\_ERROR | REFUND\_DISABLED | 9105 | Refunds have been disabled. |
| OPENPAYU\_BUSINESS\_ERROR | REFUND\_TO\_OFTEN | 9106 | Too many refund attempts have been made. |
| OPENPAYU\_ERROR\_VALUE\_INVALID | PAID | 9108 | Refund was already created. |
| OPENPAYU\_ERROR\_INTERNAL | UNKNOWN\_ERROR | 9111 | Unknown error. |
| OPENPAYU\_BUSINESS\_ERROR | REFUND\_IDEMPOTENCY\_MISMATCH | 9112 | `extRefundId` was re-used and other params do not match the values sent during the first call. |
| OPENPAYU\_BUSINESS\_ERROR | TRANS\_BILLING\_ENTRIES\_NOT\_COMPLETED | 9113 | Shop billing has not yet been completed. |
| OPENPAYU\_BUSINESS\_ERROR | TRANS\_TOO\_OLD | 9114 | The available time for refund has passed. |
| OPENPAYU\_ERROR\_VALUE\_INVALID | REMAINING\_TRANS\_AMOUNT\_TOO\_SMALL | 9115 | Transaction amount that remains after refund creation will be too small to make another refund. |

## Refund Notification

After a refund has been processed, PayU will send you a notification on refund status. This notification will contain detailed information about the refund.

Example of a Notification Sent by PayU to a Shop

```
{



"orderId": "2DVZMPMFPN140219GUEST000P01",



"extOrderId": "Order id from your system",



"refund": {



"refundId": "912128",



"extRefundId": "123456",



"amount": "15516",



"currencyCode": "PLN",



"status": "FINALIZED", // FINALIZED OR CANCELED



"statusDateTime": "2014-08-20T19:43:31.418+02:00",



"reason": "refund",



"reasonDescription": "client request",



"refundDate": "2014-08-20T19:43:30.150+02:00"



}



}
```

There are two possible return statuses in the notification:

* FINALIZED - the refund was successfully processed,
* CANCELED - the refund was canceled.

## Retrieving Refund Data

You have two options to obtain refund information in PayU. Firstly, you can retrieve the list of refunds for the specified `orderId`. Secondly, you can fetch specific refund data using the `refundId` that was returned in response to the refund creation request.

GET Request Body

When making **GET** requests, please remember **not to** include any data in the request body, as specified in the RFC 9110 standard. Requests that do not adhere to this requirement will be rejected by PayU with an HTTP 403 status.

### Retrieving List of Refunds

To retrieve the list of refunds created for a specific `orderId`, make a **GET** request to the `/api/v2_1/orders/<orderId>/refunds` endpoint. The response will provide you with a comprehensive list of refunds created for that particular order.

Retrieved list of Refunds for Specified orderId

```
{



"refunds": [



{



"refundId": "5000000142",



"extRefundId": "postman_refund1_QX9ZR7M6QP200601GUEST000P01",



"amount": "400",



"currencyCode": "EUR",



"description": "Order refund",



"creationDateTime": "2020-06-01T13:05:39.489+02:00",



"statusDateTime": "2020-06-01T13:06:03.530+02:00",



"status": "FINALIZED",



"providerPublicId": "091434767430"



},



{



"refundId": "5000000143",



"extRefundId": "postman_refund2_QX9ZR7M6QP200601GUEST000P01",



"amount": "400",



"currencyCode": "EUR",



"description": "Order refund",



"creationDateTime": "2020-06-01T13:18:03.648+02:00",



"statusDateTime": "2020-06-01T13:18:33.661+02:00",



"status": "FINALIZED",



"providerPublicId": "625707966433"



}



]



}
```

For details on response fields, please refer to Retrieve all Refunds Data section in our API Reference.

### Retrieving Specific Refund

To obtain specific data about a refund, make a **GET** request to the `/api/v2_1/orders/<orderId>/refunds/<refundId>` endpoint. In response, you will receive detailed information about the refund associated with the provided `refundId`. This allows you to access and review specific refund details as needed.

Retrieved Data about Refund with Specified refundId

```
{



"refundId": "5000000143",



"extRefundId": "postman_refund2_QX9ZR7M6QP200601GUEST000P01",



"amount": "400",



"currencyCode": "EUR",



"description": "Order refund",



"creationDateTime": "2020-06-01T13:18:03.648+02:00",



"statusDateTime": "2020-06-01T13:18:33.661+02:00",



"status": "FINALIZED",



"providerPublicId": "091434767430"



}
```

For details on response fields, please refer to Retrieve Specific Refund Data section in our API Reference.

## Refund Processing Error Codes

In case of an incorrect refund processing, such as a failure in the return authorization at the provider's end, you will receive an error response containing detailed information. Additionally, the response will include an additional `statusError` field, which provides further insights into the encountered issue.

* Provider Technical Error
* Card Refund - Invalid amount

statusError Field Example

```
{



...



"statusError": {



"code": "PROVIDER_TECHNICAL_ERROR",



"description": "Temporary problem on Provider Side"



}



}
```

statusError Field Example

```
{



...



"statusError": {



"code": "S13",



"description": "S13 - Invalid amount"



}



}
```

The table lists the error codes that can occur during refund processing and what to do in each case:

Error Codes for Processing Refunds

| ErrorCode | Description | Recommended Procedure |
| --- | --- | --- |
| BANK\_DECLINED | Bank rejected refund. | Please register a refund again. If the error occurs repeatedly please contact PayU support so that a refund to a bank account can be registered. |
| PROVIDER\_DECLINED | Provider rejected refund. | Please register a refund again. If the error occurs repeatedly please contact PayU support so that a refund to a bank account can be registered. |
| PROVIDER\_LIMIT\_ERROR | Some limit was exceeded on Provider side. | Please register a refund again. If the error occurs repeatedly please contact PayU support. |
| PROVIDER\_SECURITY\_ERROR | Some security rule was broken. | Please register a refund again. If the error occurs repeatedly please contact PayU support. |
| PROVIDER\_TECHNICAL\_ERROR | Temporary problem on Provider Side. | Please register a refund again. If the error occurs repeatedly please contact PayU support. |
| BANK\_UNAVAILABLE\_ERROR | Bank supplied by provider is temporary unavailable. | Please register a refund again after some time. |
| REFUND\_TOO\_LATE | Time to register refund was exceeded. | Please contact PayU support so that a refund to a bank account can be registered. |
| TECHNICAL\_ERROR | Some technical problem occured. | Please contact PayU support. |
| REFUND\_TOO\_FAST | Provider cannot permit to register too many refunds in given period of time. | Please register a refund again after some time. |
| REFUND\_IMPOSSIBLE | Provider permanently rejected refund. | Please contact PayU support so that a refund to a bank account can be registered. |
| S01 - SP9 | Card Scheme Provider rejected Refund Authorization. | Please consult the card status codes page, which lists codes returned for both transaction authorization and refund. |
