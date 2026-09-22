# Retrieving Transaction Data | PayU Europe Developer Guide

Source: https://developers.payu.com/europe/docs/payment-flows/transaction-retrieve/

The transaction data retrieval message serves as a valuable tool to retrieve transaction details associated with a specific `orderId`. This functionality allows you to access essential information such as bank account details or card details used in the transaction. This feature becomes particularly beneficial when you require comprehensive insights into the payment details for a given order.

## Retrieving Transaction Data Request

To retrieve transaction data, make a **GET** request to the `v2_1/orders/{orderId}/transactions` endpoint. In this case, the `orderId` should be the specific identifier you received after successfully creating the order.

GET Request Body

When making **GET** requests, please remember **not to** include any data in the request body, as specified in the RFC 9110 standard. Requests that do not adhere to this requirement will be rejected by PayU with an HTTP 403 status.

Retrieving Data Request Example

```
curl -X GET https://secure.payu.com/api/v2_1/orders/{orderId}/transactions \



-H "Content-Type: application/json" \



-H "Authorization: Bearer 3e5cac39-7e38-4139-8fd6-30adc06a61bd" \
```

For details on the request, please refer to Retrieve a Transaction section in PayU API Reference.

## Retrieving Transaction Data Response

Note that...

After a transaction has been processed, card details become available immediately. However, there might be a slight delay for bank details, which can take a few minutes or sometimes until the next business day. The availability of bank details depends on the specific bank's processing time.

* Card
* PBL / Bank Transfer

Response Example for Retrieving Card Transaction Data

```
{



"transactions": [



{



"payMethod": {



"value": "c"



},



"paymentFlow": "FIRST_ONE_CLICK_CARD",



"validUntil": "2024-06-20T09:05:44.238+02:00",



"card": {



"cardData": {



"cardNumberMasked": "543402******4014",



"cardScheme": "MC",



"cardProfile": "CONSUMER",



"cardClassification": "DEBIT",



"cardResponseCode": "000",



"cardResponseCodeDesc": "000 - OK",



"cardEciCode": "2",



"card3DsStatus": "Y",



"card3DsStatusDescription": "MessageVersion=2.1.0,browser flow,3DS method not available,dynamic authentication,no cancel indicator,no status reason",



"cardBinCountry": "PL",



"firstTransactionId": "MCC0111LL1121"



}



}



}



]



}
```

Masked Card Number

For the `paymentFlow` parameter set to **APPLE\_PAY**, **GOOGLE\_PAY\_TOKENIZED**, or **CLICK\_TO\_PAY**, the `cardNumberMasked` parameter value is a token that replaces the actual card number.

Response Example for Retrieving PBL or Bank Transfer Transaction Data

```
{



"transactions": [



{



"payMethod": {



"value": "m"



},



"paymentFlow": "PBL",



"bankAccount": {



"number": "80607787095718703296721164",



"name": "JAN KOWALSKI",



// depending on the bank, the name and address may be all included in any of below fields



"city": "WARSZAWA",



"postalCode": "02-638",



"street": "UL.NOWOWIEJSKIEGO 8",



"address": "Warszawa Nowowiejskiego 8"



}



}



]



}
```

For details on some of the parameters in the `cardData` section included in the response, please refer to the 3DS Details in Transaction Data section.

And for details on the parameters, please refer to Retreive a Transaction section in our API reference.

## paymentFlow Parameter Values

Below is a table with the values of the `paymentFlow` parameter that can occur in the response when retrieving transaction data. This parameter specifies the type of payment that was made:

paymentFlow Parameter Values

| Value | Description |
| --- | --- |
| FIRST\_ONE\_CLICK\_CARD | One Click card transaction that saves the card for future use (for CIT/MIT/recurring transactions). |
| ONE\_CLICK\_CARD | One Click card transaction (CIT/MIT/recurring). |
| ONE\_CLICK\_CARD\_RECURRING | Recurring One Click card transaction. |
| ONE\_CLICK\_MAIL\_ORDER | One Click mail order transaction. |
| ONE\_CLICK\_PHONE\_ORDER | One Click phone order transaction. |
| ONE\_CLICK\_MAIL\_RECURRING | Recurring One Click mail order transaction. |
| ONE\_CLICK\_PHONE\_RECURRING | Recurring One Click phone order transaction. |
| PEX\_BANK | PEX Bank (like PBL for some specific banks). |
| PBL | Pay-by-link transaction. |
| CARD | Standard card transaction. |
| CARD\_INSTALLMENTS | Installment card order. |
| GOOGLE\_PAY | Google Pay order. |
| GOOGLE\_PAY\_TOKENIZED | Google Pay Tokenized order. |
| APPLE\_PAY | Apple Pay order. |
| CLICK\_TO\_PAY | Click to Pay order. |
| VISA\_MOBILE | Visa Mobile order. |
| BLIK\_PBL | BLIK transaction. |
| BLIK\_AUTHORIZATION\_CODE | BLIK transaction with authorization code. |
| BBLIK\_AUTHORIZATION\_CODE\_WITH\_UID\_TOKEN\_REGISTERING | BLIK transaction with UID token registration. |
| BLIK\_UID\_TOKEN | BLIK transaction with saved UID token. |
| BLIK\_AUTHORIZATION\_CODE\_WITH\_PAYID\_TOKEN\_TYPE\_O\_REGISTERING | Recurring BLIK transaction with PAYID token registration. |
| BLIK\_PAYID\_TOKEN\_TYPE\_O | Recurring BLIK transaction with saved PAYID token. |
