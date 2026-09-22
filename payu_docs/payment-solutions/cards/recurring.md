# Recurring Payments | PayU Europe Developer Guide

Source: https://developers.payu.com/europe/docs/payment-solutions/cards/recurring/

# Recurring Payments

Recurring payments refer to regular and automatic transactions where a predetermined amount is charged to a customer's card at specified intervals.

## Service Description

The recurring payments service is built on a white label integration, enabling you to accept card payments without redirecting users to a third-party provider's page. This approach maintains security standards, reduces PCI DSS compliance efforts, offers greater flexibility, and enhances conversion rates by providing more control over the payment process.

The payment flow consists of two steps:

1. Securely capturing card credentials (front-end process).
2. Charging the card through payment transaction creation (back-end process).

Card credentials are returned in the form of a token and a masked card number, ensuring that full card details are never exposed. The back-end processing is facilitated by the OpenPayU protocol, and integration is made more convenient through the use of available SDKs.

Recurring payments are processed with multi-use tokens. All transactions, except of the first one, are not initiated by the cardholder. They can be performed by a scheduler on your side at any time, even at night. Therefore, neither 3DS nor CVV authentication is required.

The first recurring payment can be made using card data in text form, tokenized card data, or digital wallets such as Google Pay and Apple Pay.

If the user chooses to use one of the digital wallets, they must authenticate within the selected system and choose the card they will use for this recurring payment. After generating a Google Pay/Apple Pay Token, you must encrypt it using the Base64 method and include it in the request that creates the payment in the PayU system as the

```
authorizationCode
```

parameter.

Before you begin integrating the recurring payments service, make sure to contact PayU via your account manager or our contact form for necessary configuration operations.

On the Sandbox environment, REST API points of sale will be configured automatically, and you'll be able to test this functionality within 90 minutes of creation.

## Security Requirements and Recommendations

Before integrating the service, make sure to review the requirements and recommendations provided by our security experts. This will help you safeguard against potential fraud.

## Service Integration

The recurring payments service relies on tokenization. To learn more about managing tokens, refer to the linked pages:

If you want to know more about tokenization flows and general requirements, please refer to the Card Tokenization page.

### Capturing Card Credentials

For capturing card credentials, please use Secure Form.

You can also use a Google Pay Token or Apple Pay Token to provide card data, which will be used in the process of creating a token for future recurring payments. To do this, integrate with the Apple Pay or Google Pay service.

Please remember to display all the necessary information to the payer and the approval for recurring payments as outlined in "Requirements and recommendations relating to Recurring Payments".

### Integrating back-end

Standard order request should be extended by the

```
payMethods.payMethod
```

section and the

```
recurring
```

parameter, which indicates the type of recurring payment.

The

```
recurring
```

parameter can take two values:

* FIRST - first payment recurring payment.
* STANDARD - for subsequent recurring payments (user is not present).

Additionally, because each initial payment requires 3DS authentication, it is suggested to include data required by 3DS, especially

```
recurring
```

object in the

```
threeDsAuthentication
```

section. You will find more information in the section dedicated to the fields required in the 3DS standard.

Below are presented request examples for FIRST and subsequent (STANDARD) recurring payments.

* FIRST Recurring Payment
* FIRST Recurring Payment - Apple Pay
* FIRST Recurring Payment - Google Pay
* STANDARD Recurring Payment

```
```
curl -v -X POST https://secure.payu.com/api/v2_1/orders \  
-H "Content-Type: application/json" \  
-H "Authorization: Bearer 3e5cac39-7e38-4139-8fd6-30adc06a61bd" \  
-d '{  
        "notifyUrl":"https://your.eshop.com/notify",  
        "customerIp":"127.0.0.1",  
        "merchantPosId":"145227",  
        "recurring": "FIRST",  
        "description":"Laptop",  
        "currencyCode":"PLN",  
        "totalAmount":"15000",  
        "extOrderId":"n7kln2ipw5q1neabmjabc123",  
        "products":[  
            {  
                "name":"Laptop",  
                "unitPrice":"15000",  
                "quantity":"1"  
            }  
        ],  
        "buyer": {  
            "email": "john.doe@example.com",  
            "firstName": "John",  
            "lastName": "Doe",  
            "language": "en"  
        },  
        "payMethods": {  
            "payMethod": {  
                "value": "TOK_1JQMSW8MILUV69k0TVFZV593Riw2",  
                "type": "CARD_TOKEN"  
            }  
        },  
        "threeDsAuthentication": {  
            "recurring": {  
                "frequency": "30",  
                "expiry": "2025-12-31T00:00:00Z"  
            }  
        }  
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
        "recurring": "FIRST",  
        "description":"Laptop",  
        "currencyCode":"PLN",  
        "totalAmount":"15000",  
        "extOrderId":"n7kln2ipw5q1neabmjabc123",  
        "products":[  
            {  
                "name":"Laptop",  
                "unitPrice":"15000",  
                "quantity":"1"  
            }  
        ],  
        "buyer": {  
            "email": "john.doe@example.com",  
            "firstName": "John",  
            "lastName": "Doe",  
            "language": "en"  
        },  
        "payMethods": {  
            "payMethod": {  
                "value": "jp",  
                "type": "PBL",  
                "authorizationCode": "ewogICJ2ZXJzaW9uIjogIkVDX3YxIiwKICAiZGF0YSI6ICJEakk4RXo3blBoVm83NDJhR0V6QUJ6L1RmeENQdDlMU2RmMi9oKzB4SWdWSmJpM2ZRcWQ0bHYzb2dvVEkzU1E3dlpyREFXSThnMmxiZDVzZmxYQkhjMHord1NleWJzQ2NxWkIzbjFlZFJGWFU3KzZEWW1kaEZGV1dDZWp3VWM2WFpXbXNTYVZORVFmK0tjMFNlWXJqOEVza2RhcGo4YllYL1FYeFhTUHFTNElLU2pCK2YzTzBnVVhTcTdMSy9qQTlkbCtCYldXMGwzZ1hFUlU2bjVyY1luZE81cm5qaXdOVXBubTdFTUlNZk5VK0lQYnN1YnBMODJrYkwyTWRNSkIxZ3JlbDAzSjRKS2xkNkcwcEZTbWpSMm1GL3hCWS95S2tBRFJob1FrVmxEUmljdUtWTXBkUlhYYklRancveVJrTHYvdThpeTF3WEk1WW1FQkIrVzRRcFBZc3V4eXM5NGdNUGFLaGNhRUsvT2FUMDk5YUZyTkJlemJ1TE1UY1R6YmhYT3BQd1duOXBrQUswZVpOT1E9PSIsCiAgInNpZ25hdHVyZSI6ICJNSUFHQ1NxR1NJYjNEUUVIQXFDQU1JQUNBUUV4RHpBTkJnbGdoa2dCWlFNRUFnRUZBRENBQmdrcWhraUc5dzBCQndFQUFLQ0FNSUlENWpDQ0E0dWdBd0lCQWdJSWFHRDJtZG5NcHc4d0NnWUlLb1pJemowRUF3SXdlakV1TUN3R0ExVUVBd3dsUVhCd2JHVWdRWEJ3YkdsallYUnBiMjRnU1c1MFpXZHlZWFJwYjI0Z1EwRWdMU0JITXpFbU1DUUdBMVVFQ3d3ZFFYQndiR1VnUTJWeWRHbG1hV05oZEdsdmJpQkJkWFJvYjNKcGRIa3hFekFSQmdOVkJBb01Da0Z3Y0d4bElFbHVZeTR4Q3pBSkJnTlZCQVlUQWxWVE1CNFhEVEUyTURZd016RTRNVFkwTUZvWERUSXhNRFl3TWpFNE1UWTBNRm93WWpFb01DWUdBMVVFQXd3ZlpXTmpMWE50Y0MxaWNtOXJaWEl0YzJsbmJsOVZRelF0VTBGT1JFSlBXREVVTUJJR0ExVUVDd3dMYVU5VElGTjVjM1JsYlhNeEV6QVJCZ05WQkFvTUNrRndjR3hsSUVsdVl5NHhDekFKQmdOVkJBWVRBbFZUTUZrd0V3WUhLb1pJemowQ0FRWUlLb1pJemowREFRY0RRZ0FFZ2pEOXE4T2M5MTRnTEZEWm0wVVM1amZpcVFIZGJMUGdzYzFMVW1lWStNOU92ZWdhSmFqQ0hrd3ozYzZPS3BiQzlxK2hrd05GeE9oNlJDYk9sUnNTbGFPQ0FoRXdnZ0lOTUVVR0NDc0dBUVVGQndFQkJEa3dOekExQmdnckJnRUZCUWN3QVlZcGFIUjBjRG92TDI5amMzQXVZWEJ3YkdVdVkyOXRMMjlqYzNBd05DMWhjSEJzWldGcFkyRXpNREl3SFFZRFZSME9CQllFRkFJa01BdWE3dTFHTVpla3Bsb3Bua0p4Z2h4Rk1Bd0dBMVVkRXdFQi93UUNNQUF3SHdZRFZSMGpCQmd3Rm9BVUkvSkp4RStUNU84bjVzVDJLR3cvb3J2OUxrc3dnZ0VkQmdOVkhTQUVnZ0VVTUlJQkVEQ0NBUXdHQ1NxR1NJYjNZMlFGQVRDQi9qQ0J3d1lJS3dZQkJRVUhBZ0l3Z2JZTWdiTlNaV3hwWVc1alpTQnZiaUIwYUdseklHTmxjblJwWm1sallYUmxJR0o1SUdGdWVTQndZWEowZVNCaGMzTjFiV1Z6SUdGalkyVndkR0Z1WTJVZ2IyWWdkR2hsSUhSb1pXNGdZWEJ3YkdsallXSnNaU0J6ZEdGdVpHRnlaQ0IwWlhKdGN5QmhibVFnWTI5dVpHbDBhVzl1Y3lCdlppQjFjMlVzSUdObGNuUnBabWxqWVhSbElIQnZiR2xqZVNCaGJtUWdZMlZ5ZEdsbWFXTmhkR2x2YmlCd2NtRmpkR2xqWlNCemRHRjBaVzFsYm5SekxqQTJCZ2dyQmdFRkJRY0NBUllxYUhSMGNEb3ZMM2QzZHk1aGNIQnNaUzVqYjIwdlkyVnlkR2xtYVdOaGRHVmhkWFJvYjNKcGRIa3ZNRFFHQTFVZEh3UXRNQ3N3S2FBbm9DV0dJMmgwZEhBNkx5OWpjbXd1WVhCd2JHVXVZMjl0TDJGd2NHeGxZV2xqWVRNdVkzSnNNQTRHQTFVZER3RUIvd1FFQXdJSGdEQVBCZ2txaGtpRzkyTmtCaDBFQWdVQU1Bb0dDQ3FHU000OUJBTUNBMGtBTUVZQ0lRRGFIR091aStYMlQ0NFI2R1ZwTjdtMm5FY3I2VDZzTWpPaFo1TnVTbzFlZ3dJaEFMMWErL2hwODhES0owc3YzZVQzRnhXY3M3MXhtYkxLRC9RSjNtV2FnckpOTUlJQzdqQ0NBbldnQXdJQkFnSUlTVzB2dnpxWTJwY3dDZ1lJS29aSXpqMEVBd0l3WnpFYk1Ca0dBMVVFQXd3U1FYQndiR1VnVW05dmRDQkRRU0F0SUVjek1TWXdKQVlEVlFRTERCMUJjSEJzWlNCRFpYSjBhV1pwWTJGMGFXOXVJRUYxZEdodmNtbDBlVEVUTUJFR0ExVUVDZ3dLUVhCd2JHVWdTVzVqTGpFTE1Ba0dBMVVFQmhNQ1ZWTXdIaGNOTVRRd05UQTJNak0wTmpNd1doY05Namt3TlRBMk1qTTBOak13V2pCNk1TNHdMQVlEVlFRRERDVkJjSEJzWlNCQmNIQnNhV05oZEdsdmJpQkpiblJsWjNKaGRHbHZiaUJEUVNBdElFY3pNU1l3SkFZRFZRUUxEQjFCY0hCc1pTQkRaWEowYVdacFkyRjBhVzl1SUVGMWRHaHZjbWwwZVRFVE1CRUdBMVVFQ2d3S1FYQndiR1VnU1c1akxqRUxNQWtHQTFVRUJoTUNWVk13V1RBVEJnY3Foa2pPUFFJQkJnZ3Foa2pPUFFNQkJ3TkNBQVR3RnhHRUdkZGtoZFVhWGlXQkIzYm9nS0x2M251dVRlQ04vRXVUNFROVzFXWmJOYTRpMEpkMkRTSk9lN29JL1hZWHpvakxkcnRtY0w3STZDbUUvMVJGbzRIM01JSDBNRVlHQ0NzR0FRVUZCd0VCQkRvd09EQTJCZ2dyQmdFRkJRY3dBWVlxYUhSMGNEb3ZMMjlqYzNBdVlYQndiR1V1WTI5dEwyOWpjM0F3TkMxaGNIQnNaWEp2YjNSallXY3pNQjBHQTFVZERnUVdCQlFqOGtuRVQ1UGs3eWZteFBZb2JEK2l1LzB1U3pBUEJnTlZIUk1CQWY4RUJUQURBUUgvTUI4R0ExVWRJd1FZTUJhQUZMdXczcUZZTTRpYXBJcVozcjY5NjYvYXl5U3JNRGNHQTFVZEh3UXdNQzR3TEtBcW9DaUdKbWgwZEhBNkx5OWpjbXd1WVhCd2JHVXVZMjl0TDJGd2NHeGxjbTl2ZEdOaFp6TXVZM0pzTUE0R0ExVWREd0VCL3dRRUF3SUJCakFRQmdvcWhraUc5Mk5rQmdJT0JBSUZBREFLQmdncWhrak9QUVFEQWdObkFEQmtBakE2ejNLRFVSYVpzWWI3TmNOV3ltSy85QmZ0MlE5MVRhS092dkdjZ1Y1Q3Q0bjRtUGViV1orWTFVRU5qNTNwd3Y0Q01ESXQxVVFoc0tNRmQyeGQ4emc3a0dmOUYzd3NJVzJXVDhaeWFZSVNiMVQ0ZW4wYm1jdWJDWWtoWVFhWkR3bVNIUUFBTVlJQmpUQ0NBWWtDQVFFd2dZWXdlakV1TUN3R0ExVUVBd3dsUVhCd2JHVWdRWEJ3YkdsallYUnBiMjRnU1c1MFpXZHlZWFJwYjI0Z1EwRWdMU0JITXpFbU1DUUdBMVVFQ3d3ZFFYQndiR1VnUTJWeWRHbG1hV05oZEdsdmJpQkJkWFJvYjNKcGRIa3hFekFSQmdOVkJBb01Da0Z3Y0d4bElFbHVZeTR4Q3pBSkJnTlZCQVlUQWxWVEFnaG9ZUGFaMmN5bkR6QU5CZ2xnaGtnQlpRTUVBZ0VGQUtDQmxUQVlCZ2txaGtpRzl3MEJDUU14Q3dZSktvWklodmNOQVFjQk1Cd0dDU3FHU0liM0RRRUpCVEVQRncweE9EQTVNVEV4TWpFek1qaGFNQ29HQ1NxR1NJYjNEUUVKTkRFZE1Cc3dEUVlKWUlaSUFXVURCQUlCQlFDaENnWUlLb1pJemowRUF3SXdMd1lKS29aSWh2Y05BUWtFTVNJRUlCTmFyZW1CRFIwRDFjZTJYQXVteDQ4L2NCUVRtVFVDSUtPb3JTNjkxSGFsTUFvR0NDcUdTTTQ5QkFNQ0JFZ3dSZ0loQU1vMktKTWpqVEJNK3V0bGNEWGhocjl0SndLV1BOU0NBN240RlZ6QU5UaHdBaUVBcXN4VFRtOTJkdzBaTzM4WWF4blp1M1dtUmE4SG5WTThLc3hoaERjZU95QUFBQUFBQUFBPSIsCiAgImhlYWRlciI6IHsKICAgICJlcGhlbWVyYWxQdWJsaWNLZXkiOiAiTUZrd0V3WUhLb1pJemowQ0FRWUlLb1pJemowREFRY0RRZ0FFWk16bFdPeDhYbzhwWGxPdnpZT055K2d2VXk1OVpPZXVDb3Yza3pjN2ZFU2N6WlR5dm1BOWRVOUFkVk1GYVl5ZkNYbE1HNW9lZGkzV3k0eXVicWZ4dGc9PSIsCiAgICAicHVibGljS2V5SGFzaCI6ICJ4ckpxVUZPMmpONWVkR1M4aUVUa2ZOWHR3cW53U3FSVVVyUUpCeXNGcFo4PSIsCiAgICAidHJhbnNhY3Rpb25JZCI6ICJhYTBiNzdmYmI0ZjY0Y2QzZTVkZWVmNjUxNzc5MzhiMmQ4MzZlMGQ3ZDkzZDU4MDAwZDhkNTRjZmNhMTlhZTEzIgogIH0KfQ=="  
            }  
        },  
        "threeDsAuthentication": {  
            "recurring": {  
                "frequency": "30",  
                "expiry": "2025-12-31T00:00:00Z"  
            }  
        }  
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
        "recurring": "FIRST",  
        "description":"Laptop",  
        "currencyCode":"PLN",  
        "totalAmount":"15000",  
        "extOrderId":"n7kln2ipw5q1neabmjabc123",  
        "products":[  
            {  
                "name":"Laptop",  
                "unitPrice":"15000",  
                "quantity":"1"  
            }  
        ],  
        "buyer": {  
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
        "threeDsAuthentication": {  
            "recurring": {  
                "frequency": "30",  
                "expiry": "2025-12-31T00:00:00Z"  
            }  
        }  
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
        "recurring": "STANDARD",  
        "description":"Laptop",  
        "currencyCode":"PLN",  
        "totalAmount":"15000",  
        "extOrderId":"ygrm76l5ijw2u6cj57kk0r",  
        "products":[  
            {  
                "name":"Laptop",  
                "unitPrice":"15000",  
                "quantity":"1"  
            }  
        ],  
        "buyer": {  
            "email": "john.doe@example.com",  
            "firstName": "John",  
            "lastName": "Doe",  
            "language": "en"  
        },  
        "payMethods": {  
            "payMethod": {  
                "value": "TOKC_1IHRPT6HKSSS3H62K0GS8pElP862",  
                "type": "CARD_TOKEN"  
            }  
        },  
        "threeDsAuthentication": {  
            "recurring": {  
                "frequency": "30",  
                "expiry": "2025-12-31T00:00:00Z"  
            }  
        }  
    }'
```
```

```
recurring
```

Object

Highlighted in the above examples is the

```
recurring
```

object in the

```
threeDsAuthentication
```

section. The data provided within the

```
recurring
```

object will help in assigning the appropriate authentication indicator to the transaction during 3DS processing. While this object is not mandatory, we strongly recommend including it in your recurring transaction request for optimal processing.

Highlighted

```
recurring
```

object is different entity than

```
recurring
```

parameter described earlier on this page!

The POS used in examples does not have the tokenization switched on.

If the source of the card data is a Google Pay Token or Apple Pay Token, there is a high probability that 3DS authentication will not be enforced due to the security measures applied to card data by Apple Pay and Google Pay.

For details on parameters, please refer to the Create an Order section in our API Reference.

Example responses for submitting these requests are demonstrated below.

* SUCCESS
* WARNING\_CONTINUE\_3DS
* WARNING\_CONTINUE\_CVV

```
```
{  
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
  },  
  "status": {  
    "statusCode": "SUCCESS",  
    "statusDesc": "Request successful"  
  }  
}
```
```

```
```
{  
  "orderId": "ORDER_ID",  
  "status": {  
    "statusCode": "WARNING_CONTINUE_3DS",  
    "severity": "WARNING"  
  },  
  "redirectUri": "{redirectUri}"  
}
```
```

```
```
{  
  "orderId": "ORDER_ID",  
  "status": {  
    "statusCode": "WARNING_CONTINUE_CVV",  
    "severity": "WARNING"  
  },  
  "redirectUri": "{redirectUri}"  
}
```
```

### Plain Card Data Integration

The description of how to create an order with plain card data can be found in the Card Data in Text Form section.
