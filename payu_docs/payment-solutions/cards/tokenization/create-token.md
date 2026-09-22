# Creating Tokens | PayU Europe Developer Guide

Source: https://developers.payu.com/europe/docs/payment-solutions/cards/tokenization/create-token/

# Creating Tokens

## Single-use Token

There are two scenarios for a single-use token:

* a one-time payment with a single-use token - use the tokenize method with SINGLE passed as its value. This will enable you to tokenize the card information and receive a single-use token that can be used for one payment only.
* the first payment with saving the card for future use - use the tokenize method with MULTI passed as its value. This will enable you to tokenize the card information and receive a single-use token that can be used for a one-time payment, and saved for future use.

## Multi-use Token

A multi-use token (TOKC\_) is created after the first use of a single-use token (TOK\_), Google Pay Token, or Apple Pay Token.

There are two scenarios in which you can create a reusable token:

When a card is stored without making an actual purchase, it is essential to avoid creating an order with a non-zero total amount that is later canceled. Such approach is not compliant with card scheme regulations. Instead, when storing a card without making a purchase, you should set the total amount of the order to 0.

### Creating Multi-use Tokens During Purchase

Creating token during purchase is the standard and most common way to store a card.

When a customer completes a successful transaction using a single-use token (TOK\*), they may be given the option to store their card information for future use. If the customer chooses to do so during the purchase process, a multi-use token (TOKC\*) is generated and associated with their card details,

When creating a new order, you should extend it with

```
buyer
```

and

```
payMethod
```

sections where single-use token (TOK\_) is used as a

```
value
```

parameter.

Additionally,

```
cardOnFile
```

parameter should be set to FIRST (for details on

```
cardOnFile
```

parameter, please refer to Create an Order section in our API Reference).

Make sure that your point of sale (POS) is properly configured to allow the creation of multi-use tokens.

In the

```
buyer
```

section, you should send the

```
extCustomerId
```

parameter with the customer's identifier from your system. This parameter is used to retrieve the payment methods saved by the customer.

* Creating Token During Purchase
* Creating Token During Purchase - Apple Pay
* Creating Token During Purchase - Google Pay

```
```
curl -v -X POST https://secure.payu.com/api/v2_1/orders \  
-H "Content-Type: application/json" \  
-H "Authorization: Bearer 3e5cac39-7e38-4139-8fd6-30adc06a61bd" \  
-d '{  
      "notifyUrl":"https://your.eshop.com/notify",  
      "customerIp":"127.0.0.1",  
      "merchantPosId":"145227",  
      "description":"Laptop",  
      "currencyCode":"PLN",  
      "totalAmount":"15000",  
      "cardOnFile": "FIRST",  
      "extOrderId":"g1d5q9lpxz5rg556qiue0q",  
      "products":[  
         {  
            "name":     "Laptop",  
            "unitPrice":"15000",  
            "quantity": "1"  
         }  
      ],  
      "buyer": {  
          "extCustomerId": "id_12345",  
          "email": "john.doe@example.com",  
          "firstName": "John",  
          "lastName": "Doe",  
          "language": "en"  
      },  
      "payMethods": {  
          "payMethod": {  
               "value": "TOK_1IHRPT6HKSSS3H62K0GS8pElP862",  
               "type":  "CARD_TOKEN"  
          }  
      },  
      "deviceFingerprint": "1436437b3265e8311c0495a233dcd0a7"  
  }'
```
```

```
```
curl -v -X POST https://secure.payu.com/api/v2_1/orders \  
-H "Content-Type: application/json" \  
-H "Authorization: Bearer 3e5cac39-7e38-4139-8fd6-30adc06a61bd" \  
-d '{  
      "notifyUrl":"https://your.eshop.com/notify",  
      "customerIp":"127.0.0.1",  
      "merchantPosId":"145227",  
      "description":"Laptop",  
      "currencyCode":"PLN",  
      "totalAmount":"15000",  
      "cardOnFile": "FIRST",  
      "extOrderId":"g1d5q9lpxz5rg556qiue0q",  
      "products":[  
         {  
            "name":     "Laptop",  
            "unitPrice":"15000",  
            "quantity": "1"  
         }  
      ],  
      "buyer": {  
          "extCustomerId": "id_12345",  
          "email": "john.doe@example.com",  
          "firstName": "John",  
          "lastName": "Doe",  
          "language": "en"  
      },  
      "payMethods": {  
          "payMethod": {  
               "value": "jp",  
                "type": "PBL",  
                "authorizationCode":"ewogICJ2ZXJzaW9uIjogIkVDX3YxIiwKICAiZGF0YSI6ICJEakk4RXo3blBoVm83NDJhR0V6QUJ6L1RmeENQdDlMU2RmMi9oKzB4SWdWSmJpM2ZRcWQ0bHYzb2dvVEkzU1E3dlpyREFXSThnMmxiZDVzZmxYQkhjMHord1NleWJzQ2NxWkIzbjFlZFJGWFU3KzZEWW1kaEZGV1dDZWp3VWM2WFpXbXNTYVZORVFmK0tjMFNlWXJqOEVza2RhcGo4YllYL1FYeFhTUHFTNElLU2pCK2YzTzBnVVhTcTdMSy9qQTlkbCtCYldXMGwzZ1hFUlU2bjVyY1luZE81cm5qaXdOVXBubTdFTUlNZk5VK0lQYnN1YnBMODJrYkwyTWRNSkIxZ3JlbDAzSjRKS2xkNkcwcEZTbWpSMm1GL3hCWS95S2tBRFJob1FrVmxEUmljdUtWTXBkUlhYYklRancveVJrTHYvdThpeTF3WEk1WW1FQkIrVzRRcFBZc3V4eXM5NGdNUGFLaGNhRUsvT2FUMDk5YUZyTkJlemJ1TE1UY1R6YmhYT3BQd1duOXBrQUswZVpOT1E9PSIsCiAgInNpZ25hdHVyZSI6ICJNSUFHQ1NxR1NJYjNEUUVIQXFDQU1JQUNBUUV4RHpBTkJnbGdoa2dCWlFNRUFnRUZBRENBQmdrcWhraUc5dzBCQndFQUFLQ0FNSUlENWpDQ0E0dWdBd0lCQWdJSWFHRDJtZG5NcHc4d0NnWUlLb1pJemowRUF3SXdlakV1TUN3R0ExVUVBd3dsUVhCd2JHVWdRWEJ3YkdsallYUnBiMjRnU1c1MFpXZHlZWFJwYjI0Z1EwRWdMU0JITXpFbU1DUUdBMVVFQ3d3ZFFYQndiR1VnUTJWeWRHbG1hV05oZEdsdmJpQkJkWFJvYjNKcGRIa3hFekFSQmdOVkJBb01Da0Z3Y0d4bElFbHVZeTR4Q3pBSkJnTlZCQVlUQWxWVE1CNFhEVEUyTURZd016RTRNVFkwTUZvWERUSXhNRFl3TWpFNE1UWTBNRm93WWpFb01DWUdBMVVFQXd3ZlpXTmpMWE50Y0MxaWNtOXJaWEl0YzJsbmJsOVZRelF0VTBGT1JFSlBXREVVTUJJR0ExVUVDd3dMYVU5VElGTjVjM1JsYlhNeEV6QVJCZ05WQkFvTUNrRndjR3hsSUVsdVl5NHhDekFKQmdOVkJBWVRBbFZUTUZrd0V3WUhLb1pJemowQ0FRWUlLb1pJemowREFRY0RRZ0FFZ2pEOXE4T2M5MTRnTEZEWm0wVVM1amZpcVFIZGJMUGdzYzFMVW1lWStNOU92ZWdhSmFqQ0hrd3ozYzZPS3BiQzlxK2hrd05GeE9oNlJDYk9sUnNTbGFPQ0FoRXdnZ0lOTUVVR0NDc0dBUVVGQndFQkJEa3dOekExQmdnckJnRUZCUWN3QVlZcGFIUjBjRG92TDI5amMzQXVZWEJ3YkdVdVkyOXRMMjlqYzNBd05DMWhjSEJzWldGcFkyRXpNREl3SFFZRFZSME9CQllFRkFJa01BdWE3dTFHTVpla3Bsb3Bua0p4Z2h4Rk1Bd0dBMVVkRXdFQi93UUNNQUF3SHdZRFZSMGpCQmd3Rm9BVUkvSkp4RStUNU84bjVzVDJLR3cvb3J2OUxrc3dnZ0VkQmdOVkhTQUVnZ0VVTUlJQkVEQ0NBUXdHQ1NxR1NJYjNZMlFGQVRDQi9qQ0J3d1lJS3dZQkJRVUhBZ0l3Z2JZTWdiTlNaV3hwWVc1alpTQnZiaUIwYUdseklHTmxjblJwWm1sallYUmxJR0o1SUdGdWVTQndZWEowZVNCaGMzTjFiV1Z6SUdGalkyVndkR0Z1WTJVZ2IyWWdkR2hsSUhSb1pXNGdZWEJ3YkdsallXSnNaU0J6ZEdGdVpHRnlaQ0IwWlhKdGN5QmhibVFnWTI5dVpHbDBhVzl1Y3lCdlppQjFjMlVzSUdObGNuUnBabWxqWVhSbElIQnZiR2xqZVNCaGJtUWdZMlZ5ZEdsbWFXTmhkR2x2YmlCd2NtRmpkR2xqWlNCemRHRjBaVzFsYm5SekxqQTJCZ2dyQmdFRkJRY0NBUllxYUhSMGNEb3ZMM2QzZHk1aGNIQnNaUzVqYjIwdlkyVnlkR2xtYVdOaGRHVmhkWFJvYjNKcGRIa3ZNRFFHQTFVZEh3UXRNQ3N3S2FBbm9DV0dJMmgwZEhBNkx5OWpjbXd1WVhCd2JHVXVZMjl0TDJGd2NHeGxZV2xqWVRNdVkzSnNNQTRHQTFVZER3RUIvd1FFQXdJSGdEQVBCZ2txaGtpRzkyTmtCaDBFQWdVQU1Bb0dDQ3FHU000OUJBTUNBMGtBTUVZQ0lRRGFIR091aStYMlQ0NFI2R1ZwTjdtMm5FY3I2VDZzTWpPaFo1TnVTbzFlZ3dJaEFMMWErL2hwODhES0owc3YzZVQzRnhXY3M3MXhtYkxLRC9RSjNtV2FnckpOTUlJQzdqQ0NBbldnQXdJQkFnSUlTVzB2dnpxWTJwY3dDZ1lJS29aSXpqMEVBd0l3WnpFYk1Ca0dBMVVFQXd3U1FYQndiR1VnVW05dmRDQkRRU0F0SUVjek1TWXdKQVlEVlFRTERCMUJjSEJzWlNCRFpYSjBhV1pwWTJGMGFXOXVJRUYxZEdodmNtbDBlVEVUTUJFR0ExVUVDZ3dLUVhCd2JHVWdTVzVqTGpFTE1Ba0dBMVVFQmhNQ1ZWTXdIaGNOTVRRd05UQTJNak0wTmpNd1doY05Namt3TlRBMk1qTTBOak13V2pCNk1TNHdMQVlEVlFRRERDVkJjSEJzWlNCQmNIQnNhV05oZEdsdmJpQkpiblJsWjNKaGRHbHZiaUJEUVNBdElFY3pNU1l3SkFZRFZRUUxEQjFCY0hCc1pTQkRaWEowYVdacFkyRjBhVzl1SUVGMWRHaHZjbWwwZVRFVE1CRUdBMVVFQ2d3S1FYQndiR1VnU1c1akxqRUxNQWtHQTFVRUJoTUNWVk13V1RBVEJnY3Foa2pPUFFJQkJnZ3Foa2pPUFFNQkJ3TkNBQVR3RnhHRUdkZGtoZFVhWGlXQkIzYm9nS0x2M251dVRlQ04vRXVUNFROVzFXWmJOYTRpMEpkMkRTSk9lN29JL1hZWHpvakxkcnRtY0w3STZDbUUvMVJGbzRIM01JSDBNRVlHQ0NzR0FRVUZCd0VCQkRvd09EQTJCZ2dyQmdFRkJRY3dBWVlxYUhSMGNEb3ZMMjlqYzNBdVlYQndiR1V1WTI5dEwyOWpjM0F3TkMxaGNIQnNaWEp2YjNSallXY3pNQjBHQTFVZERnUVdCQlFqOGtuRVQ1UGs3eWZteFBZb2JEK2l1LzB1U3pBUEJnTlZIUk1CQWY4RUJUQURBUUgvTUI4R0ExVWRJd1FZTUJhQUZMdXczcUZZTTRpYXBJcVozcjY5NjYvYXl5U3JNRGNHQTFVZEh3UXdNQzR3TEtBcW9DaUdKbWgwZEhBNkx5OWpjbXd1WVhCd2JHVXVZMjl0TDJGd2NHeGxjbTl2ZEdOaFp6TXVZM0pzTUE0R0ExVWREd0VCL3dRRUF3SUJCakFRQmdvcWhraUc5Mk5rQmdJT0JBSUZBREFLQmdncWhrak9QUVFEQWdObkFEQmtBakE2ejNLRFVSYVpzWWI3TmNOV3ltSy85QmZ0MlE5MVRhS092dkdjZ1Y1Q3Q0bjRtUGViV1orWTFVRU5qNTNwd3Y0Q01ESXQxVVFoc0tNRmQyeGQ4emc3a0dmOUYzd3NJVzJXVDhaeWFZSVNiMVQ0ZW4wYm1jdWJDWWtoWVFhWkR3bVNIUUFBTVlJQmpUQ0NBWWtDQVFFd2dZWXdlakV1TUN3R0ExVUVBd3dsUVhCd2JHVWdRWEJ3YkdsallYUnBiMjRnU1c1MFpXZHlZWFJwYjI0Z1EwRWdMU0JITXpFbU1DUUdBMVVFQ3d3ZFFYQndiR1VnUTJWeWRHbG1hV05oZEdsdmJpQkJkWFJvYjNKcGRIa3hFekFSQmdOVkJBb01Da0Z3Y0d4bElFbHVZeTR4Q3pBSkJnTlZCQVlUQWxWVEFnaG9ZUGFaMmN5bkR6QU5CZ2xnaGtnQlpRTUVBZ0VGQUtDQmxUQVlCZ2txaGtpRzl3MEJDUU14Q3dZSktvWklodmNOQVFjQk1Cd0dDU3FHU0liM0RRRUpCVEVQRncweE9EQTVNVEV4TWpFek1qaGFNQ29HQ1NxR1NJYjNEUUVKTkRFZE1Cc3dEUVlKWUlaSUFXVURCQUlCQlFDaENnWUlLb1pJemowRUF3SXdMd1lKS29aSWh2Y05BUWtFTVNJRUlCTmFyZW1CRFIwRDFjZTJYQXVteDQ4L2NCUVRtVFVDSUtPb3JTNjkxSGFsTUFvR0NDcUdTTTQ5QkFNQ0JFZ3dSZ0loQU1vMktKTWpqVEJNK3V0bGNEWGhocjl0SndLV1BOU0NBN240RlZ6QU5UaHdBaUVBcXN4VFRtOTJkdzBaTzM4WWF4blp1M1dtUmE4SG5WTThLc3hoaERjZU95QUFBQUFBQUFBPSIsCiAgImhlYWRlciI6IHsKICAgICJlcGhlbWVyYWxQdWJsaWNLZXkiOiAiTUZrd0V3WUhLb1pJemowQ0FRWUlLb1pJemowREFRY0RRZ0FFWk16bFdPeDhYbzhwWGxPdnpZT055K2d2VXk1OVpPZXVDb3Yza3pjN2ZFU2N6WlR5dm1BOWRVOUFkVk1GYVl5ZkNYbE1HNW9lZGkzV3k0eXVicWZ4dGc9PSIsCiAgICAicHVibGljS2V5SGFzaCI6ICJ4ckpxVUZPMmpONWVkR1M4aUVUa2ZOWHR3cW53U3FSVVVyUUpCeXNGcFo4PSIsCiAgICAidHJhbnNhY3Rpb25JZCI6ICJhYTBiNzdmYmI0ZjY0Y2QzZTVkZWVmNjUxNzc5MzhiMmQ4MzZlMGQ3ZDkzZDU4MDAwZDhkNTRjZmNhMTlhZTEzIgogIH0KfQ=="  
          }  
      },  
      "deviceFingerprint": "1436437b3265e8311c0495a233dcd0a7"  
  }'
```
```

```
```
curl -v -X POST https://secure.payu.com/api/v2_1/orders \  
-H "Content-Type: application/json" \  
-H "Authorization: Bearer 3e5cac39-7e38-4139-8fd6-30adc06a61bd" \  
-d '{  
      "notifyUrl":"https://your.eshop.com/notify",  
      "customerIp":"127.0.0.1",  
      "merchantPosId":"145227",  
      "description":"Laptop",  
      "currencyCode":"PLN",  
      "totalAmount":"15000",  
      "cardOnFile": "FIRST",  
      "extOrderId":"g1d5q9lpxz5rg556qiue0q",  
      "products":[  
         {  
            "name":     "Laptop",  
            "unitPrice":"15000",  
            "quantity": "1"  
         }  
      ],  
      "buyer": {  
          "extCustomerId": "id_12345",  
          "email": "john.doe@example.com",  
          "firstName": "John",  
          "lastName": "Doe",  
          "language": "en"  
      },  
      "payMethods": {  
          "payMethod": {  
               "value": "ap",  
                "type": "PBL",  
                "authorizationCode": "eyJzaWduYXR1cmUiOiJNRVVDSVFEWTN3QlF5SEI0c1pja3RSb0pYS3htK09MY2pIekN2ZERlR24yM29YMGtrd0lnS3puUkZaWkwrc0RNdjFiNWN1RCtZdXJYTVpyYVlCc3I5aGJyYXZWWTVSb1x1MDAzZCIsInByb3RvY29sVmVyc2lvbiI6IkVDdjEiLCJzaWduZWRNZXNzYWdlIjoie1wiZW5jcnlwdGVkTWVzc2FnZVwiOlwiY0k4N3RMcXpxVEd5Q0ZuTU1DVldjVEh3M3hoWUlLK0NFbnVRNzRLK25sTHBDZ09sZnBTY2liOWpkczRzeER0TjZDdW5DcUNTTWZkLzN5SGVlUnk2YUN4MXl5cWNUNGV5Nk51ZWVCem5wckpwa21WVmdJMUpIV0xRdDRoekFYTVVBY1lBU1lMT2FiS1A5ZlVadkhrT0JEeXRENTMxanB6TlhhK1NwYy96cnBHekZLeDJDNFZVOXNDOTVxOWkrZXkra3I3Wk1OVkNPRkpQV1h1N2xLWjEwNUlPT3Fveko2LzcwTUtteFAzak04OWVlcSsvMTlRbnlIalFMWGZuUVB2UWppVUpLR0NjUktETGxyYjNYb1k1WlVVekdmTjVlWkNMekNWZzBoV0Vid1UrNko3S1dZSnlXK1dyMXI4YmFnTjl6V3NyTUtoRHBzUWJIZnl6Yit5QnpGVW94ZVVnTDRhN0ZlVnZFbGxJY0h0cXN2VENmNkZFTlYyMGFGNVZMRHY1cXpVa1YrUHpUQUliRkV1YWJBMEdvZDlVYlZDVlZ2N25NOFFGenZSUGh6WVlGVkZUbjRKSHZMMnFaNHBBUjlsRSt3XFx1MDAzZFxcdTAwM2RcIixcImVwaGVtZXJhbFB1YmxpY0tleVwiOlwiQlBITEM0c0JIcGVuWTFNMGl4bWlETXVXSlRhVEpPcWdnUlV3dGdCSk1jQnAyOFZzeEhEN3pQSTc5ODV4NEY1RWpNUDV5OGovY3VVemJlL2NHUGpPS0drXFx1MDAzZFwiLFwidGFnXCI6XCJSYVhyUE9VdWM1aXczb3hEYTBDMk1PamFLeGd4SVJRdndPc3BtdEZWMHpVXFx1MDAzZFwifSJ9"  
          }  
      },  
      "deviceFingerprint": "1436437b3265e8311c0495a233dcd0a7"  
  }'
```
```

For details on parameters, please refer to Create an Order section in our API Reference.

Highlighted above is the

```
payMethods
```

object, which contains single-use token (TOK\_)

If the transaction was conducted using Google Pay or Apple Pay, the obtained token can be used for merchant-initiated transactions (

```
cardOnFile: STANDARD_MERCHANT
```

). However, the created token cannot be used for customer-initiated transactions (

```
cardOnFile: STANDARD_CARDHOLDER
```

).

POS used in the example does not have tokenization switched on.

```
```
{  
    "status": {  
        "statusCode": "WARNING_CONTINUE_3DS",  
        "severity": "WARNING"  
    },  
    "redirectUri": "{redirectUri}",  
    "iframeAllowed": true,  
    "threeDsProtocolVersion": "3DS2"  
    "orderId": "ORDER_ID",  
    "payMethods": {  
        "payMethod": {  
            "card": {  
                "number": "424242******4242",  
                "expirationMonth": "12",  
                "expirationYear": "2017"  
            },  
            "type": "CARD_TOKEN",  
            "value": "TOKC_KPNZVSLJUNR4DHF5NPVKDPJGMX7"  
        }  
    }  
}
```
```

Highlighted in the response is the multi-use token (TOKC\_), which can be used for future payments.

The above response assumes that additional payer authentication may be required using 3DS. For more details on handling 3DS and the authentication process, please refer to the Handling 3DS section.

PayU sends payment status notifications to the URL provided in the

```
notifyUrl
```

parameter. These notifications are essential to keep your system updated with real-time information about the payment status. For further details on how to handle and process notifications, please refer to the Notifications section.

### Creating Multi-use Tokens Without Purchase

Special arrangements are required before this feature is enabled in either sandbox or production enviroment. Please contact your sales representative in PayU first to find out if you can use this service.

In some cases, you may want to store the card information without an actual purchase being made. This scenario is useful, for example, when you offer free trial periods or want to allow customers to store their card upfront for future use without any immediate charge. In such cases, you can programmatically request the creation of a multi-use token (TOKC\_) for a specific card,

Creating multi-use tokens without a purchase involves some special conditions and considerations:

* Standard order request should be extended with

  ```
  buyer
  ```

  and

  ```
  payMethod
  ```

  sections where single-use token (TOK\_) is used as a

  ```
  value
  ```

  parameter.
* In the request body, the

  ```
  totalAmount
  ```

  parameter should be set to 0 to indicate that no actual charge will be made during the token creation process. However, please note that even though the

  ```
  totalAmount
  ```

  is set to 0, you still need to provide the

  ```
  currency
  ```

  parameter for the sake of API consistency.
* ```
  products
  ```

  object is not required.
* Zero-amount orders are always auto-received - even in case when card payments are otherwise configured not to be auto-received, for zero-amount always expect status transition from PENDING to either COMPLETED or CANCELED but never to WAITING\_FOR\_CONFIRMATION.
* Zero-amount orders are not possible for "shops" configured as marketplace where

  ```
  shoppingCarts
  ```

  object is required.
* ```
  cardOnFile
  ```

  /

  ```
  recurring
  ```

  parameter should be set to FIRST (for details on

  ```
  cardOnFile
  ```

  /

  ```
  recurring
  ```

  parameter, please refer to Create an Order section in our API Reference).
* Zero-amount orders are only possible for card payments.
* Your POS must be configured to allow creating multi-use tokens and you "shop" must be configured to allow zero-amount orders.

```
```
curl -v -X POST https://secure.payu.com/api/v2_1/orders \  
-H "Content-Type: application/json" \  
-H "Authorization: Bearer 3e5cac39-7e38-4139-8fd6-30adc06a61bd" \  
-d '{  
      "notifyUrl":"https://your.eshop.com/notify",  
      "customerIp":"127.0.0.1",  
      "merchantPosId":"145227",  
      "description":"Laptop",  
      "currencyCode":"PLN",  
      "totalAmount":"0",  
      "cardOnFile": "FIRST",  
      "extOrderId":"4ifibqsc9nwkvanq6rcfm9",  
      "buyer": {  
          "extCustomerId": "id_12345",  
          "email": "john.doe@example.com",  
          "firstName": "John",  
          "lastName": "Doe",  
          "language": "en"  
      },  
      "payMethods": {  
          "payMethod": {  
               "value": "TOK_1IHRPT6HKSSS3H62K0GS8pElP862",  
               "type":  "CARD_TOKEN"  
          }  
      },  
      "deviceFingerprint": "3707dda5515f445886e3b6fff404039b"  
  }'
```
```

For details on parameters, please refer to Create an Order section in our API Reference.

The highlighted sections above represent important elements of the payment flow for creating multi-use tokens without a purchase:

* The

  ```
  totalAmount
  ```

  parameter is set to 0, which is a requirement for order requests without a purchase amount.
* Additionally, the

  ```
  payMethods
  ```

  object contains the single-use token (TOK\*), which is necessary for the first payment to create the multi-use token (TOKC\*).

POS used in the example does not have tokenization switched on.

```
```
{  
  "status": {  
    "statusCode": "WARNING_CONTINUE_3DS",  
    "severity": "WARNING"  
  },  
  "redirectUri": "{redirectUri}",  
  "iframeAllowed": true,  
  "threeDsProtocolVersion": "3DS2",  
  "orderId": "ORDER_ID",  
  "payMethods": {  
    "payMethod": {  
      "card": {  
        "number": "424242******4242",  
        "expirationMonth": "12",  
        "expirationYear": "2017"  
      },  
      "type": "CARD_TOKEN",  
      "value": "TOKC_KPNZVSLJUNR4DHF5NPVKDPJGMX7"  
    }  
  }  
}
```
```

Highlighted in the response is the multi-use token (TOKC\_), which can be used for future payments.

The above response assumes that there is a need for additional payer authentication using 3DS. For more details, please refer to the Handling 3DS section.

PayU provides payment status notifications by sending a notification to the address specified in the

```
notifyUrl
```

parameter contained in the order request body. For further information on handling and processing these notifications, you can refer to the Notifications section.

For multi-use tokens (TOKC\_), you should always retrieve them from PayU, instead of copying them from the order response. Retrieving tokens from PayU ensures that you have access to additional information such as token expiration date, token status, and more.
