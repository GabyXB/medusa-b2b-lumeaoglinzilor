# Payouts API

Source: https://developers.payu.com/europe/docs/payouts/payouts-api/

In addition to using the management panel, you have the option to create payout requests using PayU's API. To initiate a payout request, you will need to retrieve the `shopId` of the specific shop from which you want to withdraw funds.

"Post-payout" statements are not generated for withdrawals initiated through the API.

## Retrieving Shop Data
You can retrieve specific information about a shop using PayU's API.

## Creating a Payout
To make a payout through the API, you only need the ID of the shop from which you want to withdraw funds.

## Payout for a Different Bank Account
PayU provides you with a method to payout funds to a bank account other than the one specified during registration.

## Fx-payouts
The FX Payouts service extends the functionality of the Payouts API by enabling payouts to be conducted in a currency other than the native currency of the marketplace submerchant's shop.

## Creating a Card Payout
With card payouts, you can efficiently payout funds from your shop balance to the payment card specified in the request.

## Payouts Error Codes
Possible error codes for payouts.

Not directly relevant to the Medusa payment provider — payouts are a separate merchant-balance withdrawal API, not part of the order/authorization/capture/refund flow.
