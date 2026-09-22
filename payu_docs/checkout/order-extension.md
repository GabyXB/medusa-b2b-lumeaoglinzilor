# Extending Order Request | PayU Europe Developer Guide

Source: https://developers.payu.com/europe/docs/checkout/order-extension/

To create an order with an already chosen payment method, you need to include the `payMethods` section in the order request. The details and structure of the `payMethods` object are provided in our API Reference under the Create an Order section.

payMethods Object Example

```
{



"payMethods": {



"payMethod": {



"type": "PBL",



"value": "m",



//optional for BLIK (blik) and Visa Checkout (vc), see below



"authorizationCode": "123456",



//optional for Visa Checkout (vc), see below



"specificData": []



}



}



}
```

Highlighted above is the `payMethod` object, contained inside the `payMethods` section. It is used to specify the payment method selected by the customer.

For the BLIK (`value="blik"` inside `payMethod`) payment method, you have the option to either redirect the payer to an external page or capture a 6-digit authorization code directly on your page. If you choose to capture the authorization code on your page, make sure to include the `authorizationCode` parameter in the `payMethods` section of the order request body. When using this method, the HTTP success response code will be **201** instead of the standard **302**.

Note that...

All BLIK services, except for the Redirect to the BLIK Payment Page option, require a special configuration of the point of sale (POS) by PayU. The configuration for "Transparent Payment with BLIK Authorization Code" is not compatible with the "Redirect to the BLIK Payment Page" option, so it requires a separate POS setup.

To learn more about creating a new order, you can refer to the Creating a new Order section. For information about status codes, you can check the Status Codes section in the API Reference.

## Examples of the Successful Responses

* Standard
* For Banks: orx, bnx, gbx, nlx

```
{



"orderId": "VVLR1HXK2S160929GUEST000P01",



"status": {



"statusCode": "SUCCESS"



},



"redirectUri": "https://some_uri.com"



}
```

```
{



"orderId": "1BSLZN2FFZ160929GUEST000P01",



"extOrderId": "number of extOrderId",



"status": {



"statusCode": "WARNING_CONTINUE_REDIRECT"



},



"redirectUri": "https://some_uri.com"



}
```

For detailed information about the parameters and their usage, you can refer to the Create an Order section in our API Reference.

#### On this page

* Examples of the Successful Responses
