# IF++ Billing Model | PayU Europe Developer Guide

Source: https://developers.payu.com/europe/docs/billings/ifpp/

IF++ is an alternative billing model for card transactions. In this model, the cost of each card transaction is calculated based on the actual processing costs rather than a fixed fee.

The IF++ billing model consists of three components:

* **Interchange fees** - charged by the bank that issued the card.
* **Assessment fees** - charged by card networks.
* **PayU Margin** - the commission charged by PayU for providing payment services.

In the IF++ model the settlement is carried out after the end of the month. Two statements are generated for this process:

* A statement listing card transactions along with their interchange fees (fees paid to the card-issuing bank) and assessment fees (fees charged by payment networks).
* A summary statement that includes PayU's margin and calculates the billing adjustment.

Report Generation Dates

The transaction statement is generated on the 6th of the month, followed by the summary statement on the 7th. In the following days, the billing balance is adjusted, and the invoice is issued on the 10th.

These statements are available in the manager panel under on demand statements. If you'd like, you can request a configuration to have the statements automatically sent to your email address. Request for statements configuration send to operations@payu.pl.

## Daily IF++ Statements (optional)

For more frequent updates, you can request PayU to configure daily statements. These provide detailed transaction information, mirroring the fields found in monthly statements, but exclude "non-financial" costs. Delivered exclusively via email, these daily statements are not accessible through the merchant panel.

**It is important to note that these statements include only fully settled transactions, which typically means that the daily report contains transactions that were settled and received two days earlier**.

Request for statements configuration send to operations@payu.pl.

## How are Costs Calculated in the IF++?

Calculating final costs with IF++ (shown in the summary statement) is based on the following formulas:

1. Calculating the total cost of card transactions for the previous month:

ifpp\_calculated\_fee=ifpp\_interchange\_fee\_fx+ifpp\_assessment\_fee\_fx+(ifpp\_operation\_amount\_fx×ifpp\_ifpp\_margin\_percent100)\text{ifpp\\_calculated\\_fee} = \text{ifpp\\_interchange\\_fee\\_fx} + \text{ifpp\\_assessment\\_fee\\_fx} + \left( \text{ifpp\\_operation\\_amount\\_fx} \times \frac{\text{ifpp\\_ifpp\\_margin\\_percent}}{100} \right)

where:

* `ifpp_calculated_fee` - total cost of card transactions for the previous month,
* `ifpp_interchange_fee_fx` - total fees for card issuing banks,
* `ifpp_assessment_fee_fx` - total fees for payment organisations,
* `ifpp_operation_amount_fx` - total amount of completed, received card transactions (transactions of type "received" from transaction list statement),
* `ifpp_ifpp_margin_percent` - PayU margin for the transaction.

2. Calculating the billing adjustment:

Important part of the IF++ is a `ifpp_billing_correction` value, which is a difference between the total fees originally charged on the billing for card transactions and the actual cost of card transactions based on the IF++ settlement.

ifpp\_billing\_correction=ifpp\_original\_fee\_amount−ifpp\_calculated\_fee\text{ifpp\\_billing\\_correction} = \text{ifpp\\_original\\_fee\\_amount} - \text{ifpp\\_calculated\\_fee}

where:

* `ifpp_billing_correction` - the adjustment amount applied to the billing to align the balance with the actual cost of card transactions based on the IF++ settlement,
* `ifpp_original_fee_amount` - the total fees originally charged in the billing for card transactions,
* `ifpp_calculated_fee` - total cost of card transactions for the previous month.

Billing Correction Result

A negative correction value (indicated by a minus sign) means that the actual costs were higher than those calculated based on the fixed rate, so PayU will charge this amount to the seller's billing. If the correction value is positive (indicated by a plus sign), it means that the actual costs were lower than those calculated based on the fixed rate, and PayU will refund this amount to the seller.

3. Calculating the invoice amount:

Taking IF++ into consideration, the invoice amount is the total of all commissions charged in the billing for a given month, plus any adjustments applied to the billing after the end of the month, resulting from the IF++ settlement.

invoice\_amount=ifpp\_original\_fee\_amount−ifpp\_billing\_correction\text{invoice\\_amount} = \text{ifpp\\_original\\_fee\\_amount} - \text{ifpp\\_billing\\_correction}

where:

* `invoice_amount` - the invoice amount,
* `ifpp_original_fee_amount` - the total fees originally charged in the billing for card transactions; this amount is adjusted as part of the settlement,
* `ifpp_billing_correction` - the adjustment amount applied to the billing to align the balance with the actual cost of card transactions based on the IF++ settlement.

## IF++ Statements Structure

The IF++ statements provide detailed information about each transaction, including the transaction ID, amount, and currency used. They also include essential fees such as the interchange and assessment fees, along with the original fee calculated before IF++ adjustments. Additionally, they offer insights into the conversion rate and the converted amounts if the transaction and billing currencies differ. The statements also include the creation and settlement dates, as well as the billing currency used for PayU settlements. Finally, the card scheme, profile, and classification provide further details about the payment card used for the transaction.

Above information are presented in the IF++ statements in the following columns:

Columns in the IF++ Statements

| Column Name | Description |
| --- | --- |
| operation\_type | Final transaction status. |
| ifpp\_firm\_id | The ID of the firm. |
| ifpp\_shop\_name | The name of the shop on which the transaction was performed. |
| ifpp\_shop\_id | The ID of the shop on which the transaction was performed. |
| ifpp\_operation\_id | The ID of the transaction. |
| ifpp\_operation\_currency | The currency used for the transaction. |
| ifpp\_operation\_amount | The amount of the transaction. |
| ifpp\_interchange\_fee | The interchange fee amount. |
| ifpp\_assessment\_fee | The assessment fee amount. |
| ifpp\_operation\_creation\_date | The creation date of the transaction. |
| ifpp\_operation\_settlement\_date | The settlement date of the transaction. |
| ifpp\_billing\_currency | The currency in which the merchant settles with PayU. |
| ifpp\_original\_fee\_amount | The fee calculated for the transaction without IF++. |
| ifpp\_fx\_rate | The conversion rate from the transaction currency to the billing currency. If the transaction and billing currencies are the same, the rate is 1.00. |
| ifpp\_operation\_amount\_fx | The transaction amount converted to the billing currency. |
| ifpp\_interchange\_fee\_fx | The interchange fee amount calculated based on the converted transaction amount. |
| ifpp\_assessment\_fee\_fx | The assessment fee amount calculated based on the converted transaction amount. |
| ifpp\_card\_scheme | The card scheme of the payment card used for the transaction. |
| ifpp\_card\_profile | The payment card profile. |
| ifpp\_card\_classification | The type of payment card used for the transaction. |

## IF++ Statements Examples

Here are some examples of statements for the IF++ calculations for transactions and the summary:
