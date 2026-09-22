# Supporting Services | PayU Europe Developer Guide

Source: https://developers.payu.com/europe/docs/payment-solutions/blik/support-services/

# Supporting Services

This section offers information about services that will assist you in constructing and transmitting a BLIK payment request correctly.

## Retrieving OAuth Token

To execute a UID token payment, you need to retrieve an OAuth token using the

```
grant_type=trusted_merchant
```

mode, with the

```
ext_customer_id
```

and

```
email
```

context. For more information about the authentication process, please refer to the Authorizing Your Requests section.

## Retrieving Payment Methods

The payment methods retrieval service also provides payment instruments, including the UID (BLIK Oneclick) and PAYID (BLIK Recurring) tokens. Utilizing this service is essential for ensuring the accurate integration of the token payment process. Below is an example structure of the returned BLIK tokens:

* UID Token
* PAYID Token

```
```
"blikTokens": [  
    {  
        "value": "<token value>",  
        "type": "UID",  
        "brandImageUrl": "<image file url address>",  
        "bankApplicationReferences": [  
            {  
                "key": "<assignment identifier of a particaular mobile banking application>",  
                "label": "<mobile banking application assignment label>"  
            },  
            {  
                "key": "<assignment identifier of a particaular mobile banking application>",  
                "label": "<mobile banking application assignment label>"  
            }  
        ]  
    }  
]
```
```

```
```
"blikTokens": [  
    {  
        "value": "<PAYID token value>",  
        "type": "PAYID",  
        "brandImageUrl": "<image file url address>",  
        "bankApplicationReferences": [  
            {  
                "key": "<assignment identifier of a particaular mobile banking application>",  
                "label": "<mobile banking application assignment label>"  
            },  
            {  
                "key": "<assignment identifier of a particaular mobile banking application>",  
                "label": "<mobile banking application assignment label>"  
            }  
        ],  
        "recurring": {  
            "aliasLabel": "<recurring payment title>",  
            "type": "O",  
            "initializationDate": "<MIT first MIT transaction date>",  
            "expirationDate": "<PAYID token expiration date>"  
        }  
    }  
]
```
```

For details on parameters, please refer to the Payment Methods section in our API Reference.

## Retrieving Transaction Data

Transaction data for a specific order can be accessed with the transaction data retrieve service.

The

```
resultCode
```

field and the

```
blik
```

section may not appear if the handling of a particular transaction has not yet been completed:

```
```
{  
  "transactions": [  
    {  
      "payMethod": {  
        "value": "blik"  
      },  
      "paymentFlow": "<payment method handling mode>",  
      "resultCode": "<result code np. REG_ERROR_AUTH_CODE_EXPIRED>",  
      "blik": {  
        "txRef": "<transaction identifier assigned by BLIK>",  
        "extTxRef": "<transaction identifier assigned by PayU>"  
      }  
    }  
  ]  
}
```
```

For details on parameters, please refer to the Retrieve a Transaction section in our API Reference.

resultCode
codeDescription



REG\_ERROR\_TOKEN\_NONUNIQUE



Used payment token is associated with multiple devices / banking applications. It is required to specify, in the

```
appKey
```

field, the identifier of banking application associated with the payment token. A list of available alternatives (banking applications) is returned in the response to OrderCreateRequest. A list of available alternatives can also be retrieved with the

```
paymethods
```

method, but only if merchant supports ambiguity handling.



REG\_ERROR\_TOKEN\_NOT\_FOUND



Used payment token does not exist. Re-registration of the token with BLIK authorization code is required.




AUT\_ERROR\_TOKEN\_DECLINED



Refusal of the transaction processing for the submitted token, for security reasons. Re-registration of the token with BLIK authorization code is required.




REG\_ERROR\_AUTH\_CODE\_EXPIRED



BLIK authorization code has expired.




REG\_ERROR\_AUTH\_CODE\_LIMIT\_EXCEEDED



The limit for the BLIK authorization code has been exceeded.




REG\_ERROR\_AUTH\_CODE\_CANCELED



BLIK authorizaton code has beed canceled.




REG\_ERROR\_AUTH\_CODE\_USED



BLIK authorization code has already been used.




REG\_ERROR\_AUTH\_CODE\_INVALID



Incorrect BLIK authorization code.




REG\_ERROR\_USER\_APP\_NOT\_ACTIVE



User's banking application han not been registerd correctly. Contact bank to complete transaction.




REG\_ERROR\_ISSUER\_TEMPORARY



The bank selected by the user to process the payment has a technical break or temporary problems. Try to process the payment later or choose another bank.




REG\_ERROR\_ISSUER\_TOKEN\_NOT\_SUPPORTED



Chosen bank does not support tokens within processed payment.




REG\_ERROR\_BLIK\_INTERNAL



Internal error on the BLIK's side. The user can try again to request proccessing of a new transaction.




AUT\_ERROR\_BLIK\_INTERNAL



Internal error on the BLIK's side. The user can try again to request proccessing of a new transaction.




REG\_ERROR\_VALIDATION



Refusal to start the transaction due to incorrect data in the request. Please correct the data before retrying the payment.




REG\_ERROR\_INTERNAL



Internal error on PayU's side. The user can try again to request proccessing of a new transaction. In case of another failed attempt, please contact PayU.




AUT\_ERROR\_INTERNAL



Internal error on PayU's side. The user can try again to request proccessing of a new transaction. In case of another failed attempt, please contact PayU.




AUT\_ERROR\_USER\_TIMEOUT



The payment was not confirmed in time in the bank's application.




AUT\_ERROR\_LIMIT\_EXCEEDED



Payment rejected due to exceeding the limit.




AUT\_ERROR\_INSUFFICIENT\_FUNDS



Payment rejected due to lack of funds.




AUT\_ERROR\_USER\_DECLINED



Payment rejected by the user in bank's mobile application.




AUT\_ERROR\_ISSUER\_DECLINED



Payment rejected by bank.




AUT\_ERROR\_BLIK\_DECLINED



Payment rejected by BLIK.




OK



Transaction successful - settled or unclaimed by the merchant.




REG\_ERROR\_ANTIFRAUD\_DECLINED



Transaction rejected at the authoriztion stage by the antifraud system.




AUT\_ERROR\_ANTIFRAUD\_DECLINED



Transaction rejected at the authoriztion stage by the antifraud system.




AUT\_ERROR\_NO\_AUTHORIZATION



Authorization was not received, transaction cancelled.




AUT\_ERROR\_ISSUER\_TEMPORARY



Payment rejected due to temporary problems with the bank. The user should try to make the payment later or choose another bank.




AUT\_ERROR\_MIT\_NOT\_ALLOWED



BLIK Recurring service is disabled on the BLIK side.
