# Sandbox Environment

Source: https://developers.payu.com/europe/docs/testing/sandbox/

The Sandbox environment is a near-replica of PayU's production system, designed for integration and testing purposes. To access it, register separately with just an email address.

Sandbox traffic is limited (not for performance testing) — excessive traffic gets HTTP 429.

## Public POS credentials (includes a RON one — relevant for Romania)

**Public POS - PLN**
```
POS ID (pos_id):                    300746
Second key (MD5):                   b6ca15b0d1020e8094d9b5f8d163db54
OAuth protocol - client_id:         300746
OAuth protocol - client_secret:     2ee86a66e5d97e3fadc400c9f19b065d
```

**Public POS - BGN**
```
POS ID (pos_id):                    404815
Second key (MD5):                   87f410056e1ec5ff64f6bea777a0e694
OAuth protocol - client_id:         404815
OAuth protocol - client_secret:     89e263df5657cccfe7d1d2a0f50b6e41
```

**Public POS - RON**
```
POS ID (pos_id):                    491057
Second key (MD5):                   bac30a8686d9a31cbc9f3a25553e2f62
OAuth protocol - client_id:         491057
OAuth protocol - client_secret:     d807005b11ca38eea8a3c1a794635b4f
```

Romanian Transfers supported: Banca Transilvania (bts).

## Test Cards (Romania-relevant subset + general)

All test cards support 3DS2 authentication. Orders with card token or plain card number return **WARNING_CONTINUE_3DS** unless out of SCA scope (recurring/MOTO).

Key rows:
| Number | Month | Year | CVV | 3DS Result | Behavior |
| --- | --- | --- | --- | --- | --- |
| 4444333322221111 | 12 | 29 | 123 | default | Positive authorization |
| 5000105018126595 | 12 | 29 | 123 | default | Negative authorization |
| 4245757666349685 | 12 | 29 | 123 | Challenge required | Positive authorization |
| 4147139303693610 | 12 | 29 | 123 | Challenge | 3DS challenge only if Sandbox account registered with Romania as main market |

Romanian installment test cards (STAR_BT, BRD_INSTALLMENTS, GARANTI_RO, RAIFFEISEN, UNICREDIT, ALPHABANK_INSTALLMENTS) also listed — not needed for base provider.

**Key facts for provider testing**: use RON public POS (pos_id 491057) for sandbox integration tests against a real (non-mocked) OpenPayU sandbox if desired; `WARNING_CONTINUE_3DS` is a real order status to expect/handle in authorizePayment.
