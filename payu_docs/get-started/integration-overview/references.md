# Integration References | PayU Europe Developer Guide

Source: https://developers.payu.com/europe/docs/get-started/integration-overview/references/

On this page, you'll find useful resources for using the PayU system, including a link to the API reference documentation that outlines endpoints and response formats. Additionally, there are tables detailing supported currencies and languages, as well as a technical reference for available payment methods—everything designed to streamline your integration process.

## API Reference

For details on status codes, request parameters, or authentication methods, please refer to the PayU Europe API Reference.

## Currencies Reference

With PayU, you can configure two different currencies for a single shop:

* **Transaction Currency**: Defines the currency for payment transactions and determines the currency in which the payer can make payments. The transaction currency also influences the availability of payment methods:

  + Card payments are available in any currency.
  + Other methods, such as bank transfers, are only available in CZK, EUR, and PLN.
* **Billing Currency**: Used for transferring funds to your account. By default, PayU settles with you in the same currency in which the transaction was processed, maintaining a 1:1 exchange rate.

Remember

Depending on the selected settlement currency, additional fees and restrictions on payout frequency may apply.

Below is a table displaying the list of transaction currencies that PayU can settle with on a 1:1 basis.

Currencies

| Code | Name |
| --- | --- |
| CHF | Swiss franc |
| CZK | Czech koruna |
| DKK | Danish krone |
| EUR | Euro |
| GBP | Pound sterling |
| HUF | Hungarian forint |
| NOK | Norwegian krone |
| PLN | Polish złoty |
| RON | Romanian leu |
| SEK | Swedish krona |
| USD | US dollar |

An additional feature (ICP) is also available, allowing the transaction currency to be automatically converted into the settlement currency selected by the merchant—currently EUR or USD. For more information, please contact your account manager or reach out via our .

## Languages Reference

The following table presents the list of languages that can be used as the `language` parameter in the buyer object.

The table outlines the language support for:

* **Paywall**: Refers to a page hosted by PayU where the payer can select from all the payment methods configured on your POS (Point of Sale).
* **Card form**: Indicates the language support for the card payment form hosted on the PayU payment page.
* **Email**: Specifies the language support for emails containing payment-related information sent to the payer.

Available languages

| Code | Language | Paywall | Paywall Card Form | Email | Secure Form |
| --- | --- | --- | --- | --- | --- |
| pl | Polish | Yes | Yes | Yes | Yes |
| en | English | Yes | Yes | Yes | Yes |
| cs | Czech | Yes | Yes | Yes | Yes |
| bg | Bulgarian | No | Yes | Yes | Yes |
| da | Danish | No | Yes | Yes | Yes |
| de | German | Yes | Yes | Yes | Yes |
| el | Greek | No | Yes | Yes | Yes |
| es | Spanish | Yes | Yes | Yes | Yes |
| et | Estonian | No | Yes | No | Yes |
| fi | Finnish | No | Yes | No | Yes |
| fr | French | No | Yes | Yes | Yes |
| hr | Croatian | No | Yes | Yes | Yes |
| hu | Hungarian | No | Yes | Yes | Yes |
| it | Italian | Yes | Yes | Yes | Yes |
| lt | Lithuanian | No | Yes | Yes | Yes |
| lv | Latvian | No | Yes | Yes | Yes |
| nl | Dutch | Yes | Yes | Yes | Yes |
| pt | Portuguese | Yes | Yes | No | Yes |
| ro | Romanian | No | Yes | Yes | Yes |
| ru | Russian | No | Yes | No | Yes |
| sk | Slovak | Yes | Yes | Yes | Yes |
| sl | Slovenian | No | Yes | No | Yes |
| sr | Serbian | No | Yes | No | Yes |
| sv | Swedish | No | Yes | Yes | Yes |
| tr | Turkish | No | Yes | Yes | Yes |
| uk | Ukrainian | No | Yes | Yes | Yes |

## Payment Methods Reference

To ensure that your clients can pay only with currently available options, it is highly recommended to use automatic payment method retrieval. This feature enables you to dynamically retrieve and display the available payment methods at checkout, ensuring a seamless user experience:

* If you are using the PayU hosted payment page (with the `payMethod` parameter set to `PAYMENT_WALL`, or omitted altogether), we take care of everything, including logotypes, which are updated automatically.
* If you have implemented the payment methods on your own in your e-shop, you can follow these instructions.
* If you are still using Classic API (NewPayment) and you don't plan to upgrade to REST API soon, then please .

Thanks to the payment methods retrieval service, our 24/7 monitoring takes care of deactivating the channels in case of planned maintenance or unexpected outage. Should this happen, the consumer can, for example, pay by credit card if their bank is unable to process the transfer at that point in time.

Automatic Cancellation of Transactions

See the Automatic Cancellation of Transactions section below for cancellation times specific to each payment method.

The following tables outline the technical specifications for the payment methods available on PayU Europe. The **Value** column lists the codes that can be used to specify the payment methods in the request. These codes should be passed in the `value` parameter within the `payMethod` object. For more information, please refer to our API Reference.

### Card-based Payment Methods

The table below provides an overview of the available card payment methods:

Card Based Payment Methods

| Value | Transaction Amount | Description | Booking |
| --- | --- | --- | --- |
| c | 0,01 - 999999,99 | Payment card (credit, debit, prepaid) - CHF, EUR, GBP, USD. | 24h/7 |
| c | 0,05 - 999999,99 | Payment card (credit, debit, prepaid) - PLN, RON. | 24h/7 |
| c | 0,30 - 999999,99 | Payment card (credit, debit, prepaid) - CZK. | 24h/7 |
| c | 0,02 - 999999,99 | Payment card (credit, debit, prepaid) - BGN. | 24h/7 |
| c | 1,00 - 999999,99 | Payment card (credit, debit, prepaid) - RUB. | 24h/7 |
| c | 5 - 9999999 | Payment card (credit, debit, prepaid) - HUF. | 24h/7 |
| c | 0,50 - 9999999,99 | Payment card (credit, debit, prepaid) - all other supported currencies. | 24h/7 |
| jp | as above for payment cards | Apple Pay is a source of card data - authorization and settlement are done in the same way as for a standard card payment. In the panel and on statements, Apple Pay transactions are marked as card payments, i.e. you may use the 'jp' value to initiate Apple Pay payment, but the transaction created will be marked with 'c'. To check if the transaction was done via Apple Pay, you need to check "payment flow" value. The value can be obtained through Transaction Data Retrieve. | 24h/7 |
| ap | as above for payment cards | Google Pay (formerly Android Pay) is a source of card data - authorization and settlement are done in the same way as for a standard card payment. In the panel and on statements, Google Pay transactions are marked as card payments, i.e. you can use the 'ap' value to initiate Google Pay payment, but the transaction created will be marked with 'c'. To check if the transaction was done via Google Pay, you need to check "payment flow" value. The value can be obtained through Transaction Data Retrieve. | 24h/7 |
| vm | as above for payment cards | Visa Mobile is a source of card data - authorization and settlement are done in the same way as for a standard card payment. In the panel and on statements, Visa Mobile transactions are marked as card payments, i.e. you can use the 'vm' value to initiate Visa Mobile payment, but the transaction created will be marked with 'c'. To check if the transaction was done via Visa Mobile, you need to check "payment flow" value. The value can be obtained through Transaction Data Retrieve.   **Currently available only for Polish shops and the PLN currency**. | 24h/7 |

### Installments and Pay Later

The following is an overview of the available credit payment methods (installments and Pay Later methods):

* PayU | Installments is available only on the Polish market.
* Klarna | PayU Pay Later is available on the Polish, Czech, German, Slovak, Hungarian, and Romanian markets.
* Twisto | PayU Pay Later is available on the Polish and Czech markets.
* PayPo | PayU Pay Later is available on the Polish and Romanian markets.
* PragmaPay | PayU Pay Later is available on the Polish market.
* BLIK Pay Later is available on the Polish market and only with the redirection to the BLIK payment page.

Installments and Pay Later Payment Methods

| Value | Transaction amount | Name | Currency |
| --- | --- | --- | --- |
| ai | 100,00 - 50000,00\* | PayU | Installments | PLN |
| dpkl | 1,00 - 7000,00 | Klarna | PayU Pay Later (Poland) | PLN |
| dpt | 1,00 - 4000,00 | Twisto | PayU Pay Later (Poland) | PLN |
| dpp | 10,00 - 8000,00 | PayPo | PayU Pay Later (Poland) | PLN |
| ppf | 100,00 - 50000,00 | PragmaPay | PayU Pay Later (Poland) | PLN |
| blikbnpl | 30,00 - 4000,00 | BLIK Pay Later (Poland) | PLN |
| dpklczk | 1,00 - 25000,00 | Klarna | PayU Pay Later (Czech) | CZK |
| dpcz | 3,00 - 999999,99 | Pay Later with Twisto (Czech) | CZK |
| dpts | 1000,00 - 100000,00 | Twisto Pay in 3 (Czech) | CZK |
| dpkleur | 1,00 -10000,00 | Klarna | PayU Pay Later (Germany) | EUR |
| dpkleur | 1,00 -1000,00 | Klarna | PayU Pay Later (Slovakia) | EUR |
| dpklhuf | 40 - 400000 | Klarna | PayU Pay Later (Hungary) | HUF |
| dppron | 50,00 - 2500,00 | PayPo | PayU Pay Later (Romania) | RON |
| dpprons | 50,00 - 2500,00 | PayPo Pay in 3 (Romania) | RON |
| dpklron | 5 - 5000 | Klarna | PayU Pay Later (Romania) | RON |

* \* - depending on the variant

### Polish Online Bank Transfers (PLN)

The table below provides an overview of the available Polish Online Bank Transfer payment methods:

Available Polish Online Bank Transfers

| Value | Transaction amount (PLN) | Name | Booking |
| --- | --- | --- | --- |
| blik | 0,01 - 49999,99 | BLIK | 24h/7 |
| m | 0,37 - 999999,99 | mTransfer - mBank | 24h/7 |
| w | 0,37 - 999999,99 | Przelew24 - Santander (form. BZ WBK) | 24h/7 |
| o | 0,37 - 999999,99 | Pekao24Przelew - Bank Pekao | 24h/7 |
| i | 0,37 - 999999,99 | Płacę z Inteligo | 24h/7 |
| p | 0,37 - 999999,99 | Płać z iPKO | 24h/7 |
| g | 0,37 - 999999,99 | Płać z ING | 24h/7 |
| gbx | 1,00 - 999999,99 | Płacę z VeloBank | 24h/7 |
| l | 0,37 - 999999,99 | Credit Agricole | 24h/7(\*) |
| ab | 0,37 - 999999,99 | Płacę z Alior Bankiem | 24h/7 |
| bn | 0,37 - 999999,99 | Bank Nowy S.A. | 24h/7 |
| wm | 0,37 - 999999,99 | Przelew z Millennium | 24h/7 |
| wc | 0,37 - 999999,99 | Przelew z Citi Handlowego | 24h/7 |
| bo | 0,37 - 999999,99 | Płać z BOŚ | 24h/7 |
| bnx | 0,37 - 999999,99 | BNP Paribas | 24h/7 |
| bs | 0,50 - 999999,99 | Banki Spółdzielcze | 24h/7 |
| nstb | 0,50 - 999999,99 | Nest bank | 24h/7 |
| plsb | 0,50 - 999999,99 | Plus Bank | 24h/7 |
| wys | 0,01 - 999999,99 | Bank Pocztowy | 24/7(\*\*) |
| b | 0,50 - 999999,99 | Przelew bankowy |  |

* \* - Between 23:45 and 3:15 daily, cut-off operations are run, which can cause breaks in payment processing.
* \*\* - Transactions received on weekends are settled on Monday.

### Czech Online Bank Transfers (CZK)

At PayU, we offer two types of Czech online transfers: standard and the open banking.

The table below highlights Czech Online Bank Transfer payment methods available in PayU:

Czech Payment Methods

| Value | Transaction amount (CZK) | Name |
| --- | --- | --- |
| cs | 3,00 - 999999,99 | Česká spořitelna |
| mp | 3,00 - 999999,99 | mBank |
| kb | 3,00 - 999999,99 | Komerční banka |
| rf | 3,00 - 999999,99 | Raiffeisenbank |
| pg | 3,00 - 999999,99 | Moneta Money Bank |
| pf | 3,00 - 999999,99 | Fio banka |
| cb | 3,00 - 999999,99 | ČSOB |
| uc | 3,00 - 999999,99 | UniCredit |
| bt | 3,00 - 999999,99 | Bank transfer |
| pt | 3,00 - 999999,99 | Postal transfer |
| qrcz | 3,00 - 999999,99 | QR Payment |

### Slovak Online Bank Transfers (EUR)

The table below provides an overview of the available Slovak Online Bank Transfer payment methods:

Slovak Online Bank Transfer Payment Methods

| Value | Transaction amount (EUR) | Name | Booking |
| --- | --- | --- | --- |
| bliksk | 0,5 - 999999,99 | BLIK SK | 24h/7 |
| posta | 0,5 - 999999,99 | Poštová banka, a. s. | 24h/7 |
| sporo | 0,5 - 999999,99 | Slovenská sporiteľňa, a. s. | 24h/7 |
| tatra | 0,5 - 999999,99 | Tatra banka, a. s. | 24h/7 |
| viamo | 0,5 - 999999,99 | Viamo | 24h/7 |
| vub | 0,5 - 999999,99 | Všeobecná úverová banka, a. s. | 24h/7 |

### Romanian Online Bank Transfers (RON)

At PayU, we offer two types of Romanian online transfers: standard and the open banking.

The table below highlights Romanian Online Bank Transfer payment methods available in PayU:

Romanian Payment Methods

| Value | Transaction amount (RON) | Name |
| --- | --- | --- |
| ropay | 0,37 - 99999,00 | Ropay |
| ucro | 1,0 - max amount not specified | Wire Transfer |

### Open Banking Payment Methods

Open Banking is an approach to providing financial services that relies on sharing banking data and functionalities through application programming interfaces (APIs). The primary goal of Open Banking is to facilitate access to financial data and services from various financial institutions through a single platform or application. It is an initiative aimed at creating a more open, competitive, and innovative environment within the banking sector.

Note that...

When utilizing open banking payment methods, the customer is redirected from the banking system to the PayU system and then further to the merchant's page. Without the customer returning from the bank's page, PayU is unable to finalize the payment.

#### Open Banking Czech Payment Methods

Below are the open banking Czech payment methods available through PayU:

Open Banking Czech Payment Methods

| Value | Transaction amount (CZK) | Name |
| --- | --- | --- |
| css | 3,00 - 999999,99 | Česká spořitelna |
| pfs | 3,00 - 999999,99 | Fio Banka |
| kbs | 3,00 - 999999,99 | Komerční banka |
| airs | 3,00 - 999999,99 | Air Bank |
| cbs | 3,00 - 999999,99 | ČSOB |
| creds | 3,00 - 999999,99 | Banka Creditas |
| jtbs | 3,00 - 999999,99 | J&T Banka |
| mons | 3,00 - 999999,99 | Moneta Money Bank |
| rbczs | 3,00 - 999999,99 | Raiffeisen Bank |
| ucczs | 3,00 - 999999,99 | UniCredit |
| mps | 3,00 - 999999,99 | mBank |

Note that...

**Value** column represents the values used during the order creation process.

##### ClientID

ClientID Availability

The ClientID functionality is available only for the open banking Czech payment methods.

The ClientID functionality simplifies the payment authorization process from the end-user's perspective. It allows for the storage of user consent to retrieve a list of bank accounts associated with a given user identifier (called 'ClientID') without requiring authorization for every payment. This consent is valid for 180 days, and re-authorization is required only when the consent expires.

ClientID is generated based on three fields in Order Create Request: `buyer.firstName`, `buyer.lastName`, `buyer.email`. You are responsible for providing a unique set of these three fields for each unique user. All these fields must be filled; otherwise, a transaction will still be created, but the ClientID functionality will not be used.

Example of buyer Section with Required Data for ClientID

```
"buyer": {



"email": "email@email.com",



"firstName": "John",



"lastName": "Doe"



}
```

#### Open Banking Romanian Payment Methods

Below are the open banking Romanian payment methods available through PayU:

Open Banking Romanian Payment Methods

| Value | Transaction amount (RON) | Name |
| --- | --- | --- |
| bcrs | 1,00 - 49999,00 | BCR |
| bts | 1,00 - 7500,00 | Banca Transilvania |
| ingros | 1,00 - 49999,00 | ING |
| brdros | 1,00 - 49999,00 | BRD |
| rbros | 1,00 - 49999,00 | Raiffeisen |
| ucros | 1,00 - 49999,00 | Unicredit |

Note that...

**Value** column represents the values used during the order creation process.

### International Payment Methods

The table below provides an overview of the available international payment methods:

Note that...

Please contact your account manager to request activation.

International Payment Methods

| Value | Transaction amount (equivalent in EUR) | Name | Type | Availability | Currency |
| --- | --- | --- | --- | --- | --- |
| pbc | 1,00 - 999999,99 | Bancontact | Payment Card | BE | EUR |
| pmb | 1,00 - 999999,99 | MyBank | Standard Bank Transfer / Online Bank Transfer | IT | EUR |
| pscd | 1,00 - 1000,00 | PaySafeCard | Prepaid Voucher | AT, BE, CY, DE, ES, FI, FR, IT, LI, LT, LU, MT, NL, PT, SI, SK | EUR |
| sdd | 1,00 - 1000,00 | SEPA Direct Debit | Online Bank Transfer | AT, BE, CH, CY, CZ, DE, DK, EE, ES, FI, FR, GR, HR, HU, IE, IS, IT, LI, LT, LU, LV, MC, MT, NL, NO, PT, RO, SE, SI, SK, SM | EUR |
| pmbc | 1,00 - 99999,99 | Multibanco | Online Bank Transfer | PT | EUR |
| ptrl | 1,00 - 1000,00 | Trustly | Online Bank Transfer | DE, DK, EE, ES, FI, LT, LV, NL, NO, PT, SE | EUR, DKK\*, NOK\*, SEK\* |

* CHF\* - only in combination with country code CH,
* DKK\* - only in combination with country code DK,
* NOK\* - only in combination with country code NO,
* SEK\* - only in combination with country code SE.

### Automatic Cancellation of Transactions

The table below shows the time duration after which transactions will be marked as "CANCELLED":

Automatic Cancellation of Transactions

| Payment Methods | Unpaid Transactions | Waiting to be received |
| --- | --- | --- |
| Card Payments | **2 hours** | Card schemes capture times |
| Installments and Pay later | **5 days** - for PayU Installments (**ai**) **10 days** - for other methods | **5 day** - for PayU Installments (**ai**) **10 days** - for other methods |
| Polish pay-by-link Online Transfers (PLN) | **5 days** (**10 days** for "Przelew bankowy" (**b**) method) | **10 days** |
| Czech pay-by-link Online Transfers (CZK) | **14 days** - for bank transfer (**bt**) and postal transfer (**pt**)   **10 days** - for other methods | **14 days** - for bank transfer (**bt**) and postal transfer (**pt**)   **10 days** - for other methods |
| Slovak pay-by-link Online Transfers (EUR) | **10 days** | **10 days** |
| International Payment Methods | **10 days** | **10 days** |
