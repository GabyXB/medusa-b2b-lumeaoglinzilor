import { parseBnrRates } from "../bnr-client";

// Fragment real din https://curs.bnr.ro/nbrfxrates.xml (verificat 2026-09-08).
const SAMPLE_XML = `<?xml version="1.0" encoding="utf-8"?>
<DataSet xmlns="https://www.bnr.ro/xsd">
<Header><Publisher>National Bank of Romania</Publisher><PublishingDate>2026-09-08</PublishingDate><MessageType>DR</MessageType></Header>
<Body><Subject>Reference rates</Subject><OrigCurrency>RON</OrigCurrency>
<Cube date="2026-09-08">
<Rate currency="AED">1.2313</Rate>
<Rate currency="EUR">5.2523</Rate>
<Rate currency="USD">4.5224</Rate>
<Rate currency="HUF" multiplier="100">1.4419</Rate>
</Cube></Body></DataSet>`;

describe("parseBnrRates", () => {
  it("extrage cursurile RON per unitate din XML-ul BNR real", () => {
    expect(parseBnrRates(SAMPLE_XML)).toEqual({
      AED: 1.2313,
      EUR: 5.2523,
      USD: 4.5224,
      HUF: 0.014419, // 1.4419 / multiplier(100)
    });
  });

  it("returnează obiect gol pentru XML fără <Rate> (ex: redirect la o pagină HTML)", () => {
    expect(parseBnrRates("<!doctype html><html>not xml</html>")).toEqual({});
  });
});
