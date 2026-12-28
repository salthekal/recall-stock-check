# Recall and stock check for a medical device warehouse

**[Open the live tool](https://salthekal.github.io/recall-stock-check/)**

A recall notice arrives. Where is every affected unit?

The company sees its stock in one system (JD Edwards), and its warehouse partner in another (JDA / Blue Yonder). Someone has to find each affected lot in both, block it, and list which hospitals received it. If the two systems disagree, units go missing at the worst moment.

![Lots to block after a recall](docs/recall.jpg)

## What it does

- **Recall:** paste a notice. Each lot in stock is marked block, check the label, or not affected, with the customers who received it.
- **Stock differences:** compares both systems by lot and expiry date, and gives the likely cause and the correction to make in JDE.
- **Expiry and discard:** the monthly discard list. Expired units that are part of a recall stay on hold.
- **Record and routine:** a draft recall record and a draft work instruction.

It works in the browser. Files you load are not uploaded anywhere.

![Differences between the two systems](docs/differences.jpg)

## Why it looks up lots instead of reading the notice

In 2026, up to 16 December, the FDA published 2,960 device recall notices, and there is no fixed format. Half are shorter than 200 characters, one has almost 9 million, and about 1 in 6 covers "all lots" or something similar. So the tool takes each lot in the warehouse and checks if the notice names it.

## Test on real FDA notices

1,574 notices had a readable item number and lot.

| Test | Result |
|---|---|
| Lots that are in the notice | 3,576 of 3,576 blocked |
| Lots that differ by one digit, so not affected | 0 of 3,552 blocked by mistake, 25 sent to a label check |
| Lots typed with a lookalike letter, such as O for 0 | 3,350 of 3,351 sent to a label check |

The item numbers and lots in this test come from the notices themselves, so it measures the matching and not a real warehouse.

## Limits

- The example stock, orders and customers are invented. Only the recall notice (FDA Z-0556-2027) is real.
- It has not been used with real JDE or JDA exports. It is built from public field names, and every company sets these systems up differently.
- Notices with a range of lots, or no lots at all, go to a person.
- It supports a quality team and does not replace their procedure or decision.

## Run it

```
node test.js       # checks the logic on the example warehouse
node fda_test.js   # repeats the FDA test (needs internet)
python3 build.py   # rebuilds docs/index.html
```

Data: [openFDA device enforcement reports](https://open.fda.gov/apis/device/enforcement/). openFDA asks users to treat its data as unvalidated. Not connected to the FDA, Oracle or Blue Yonder.

Made by [Salman Aboud](https://salmanaboud.com), with AI coding tools.
