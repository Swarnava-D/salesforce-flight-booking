# Flight Booking test plan

These 16 scenarios describe the behaviour I would verify in a Salesforce test org. They have not been run against an org. Several depend on changes to the prototype. The [local JavaScript observations](../checks/observations.txt) record the current behaviour separately.

## Prepare the records

Use fictional passengers and a controlled test inbox. Choose a future date for the Salesforce records. The fixed date in the [browser demo](https://swarnava-d.github.io/projects/flight-booking/index.html#demo) belongs to the simulation.

| Flight | Route | Departure | Sample fare | Purpose |
| --- | --- | --- | ---: | --- |
| A | Delhi to Pune | Chosen day | 3,000 | First match |
| B | Delhi to Pune | Chosen day | 6,000 | Second match with a different record ID |
| C | Pune to Delhi | Chosen day | 4,000 | Reverse route |
| D | Delhi to Pune | Next day | 5,000 | Different date |

Give A and B distinct cabin classes. For the selection test, repeat the search after giving them the same carrier name. Compare records by ID even if the row order changes. For the final-seat scenario, start with capacity 10 and 9 tickets booked.

## Search and selection

| ID | Action | Expected outcome after improvements |
| --- | --- | --- |
| 01 | Search Delhi to Pune on the chosen day. | Only A and B appear. Each fare shows its currency and cabin class. |
| 02 | Try an empty city, identical cities and a date in the past. | Each invalid request stops before the search and identifies the field to correct. |
| 03 | Run a successful search, then search a route with no flights. | Old rows disappear and the user sees a no-results message. |
| 04 | Delay one response, start a second search and allow the first response to arrive last. Repeat with a failed second search. | Only the newest search controls the table. A failed search offers a retry without stale rows. |
| 05 | Choose B when both records show the same carrier name. | The form shows 6,000 and the eventual booking references B. |

## Booking and confirmation

| ID | Action | Expected outcome after improvements |
| --- | --- | --- |
| 06 | Submit an empty form, then try an invalid email address. | The form explains the error. No booking or email is created. |
| 07 | Enter fictional details, close the form and select a different flight using the keyboard. | The new form starts empty. Focus enters the labelled dialog and returns to the original button on close. |
| 08 | Confirm one valid booking. | One booking links to the selected flight with the agreed fare and cabin. Availability falls by one. The traveller sees the Salesforce ticket number. |
| 09 | Check the test email, then edit an unrelated booking field. | One email shows the correct ticket, airline name, route, date and fare. The edit sends no duplicate. |
| 10 | Change the fare in Salesforce while the form is open. | The user sees the revised price and must accept it before saving. |
| 11 | Confirm twice quickly, then retry the same booking request. | One booking, one inventory change and one confirmation share a single ticket reference. |
| 12 | Have two test users request the final seat at the same time. | One booking succeeds. The other user sees a sold-out message. Availability ends at zero. |
| 13 | Simulate a failed inventory update in an isolated test. | The booking and inventory changes roll back together. No email is sent. |

## Permissions, pricing and accessibility

| ID | Action | Expected outcome after improvements |
| --- | --- | --- |
| 14 | Compare an authorised agent with a user who lacks access to passenger data. | Only authorised users can read passenger details. Verify object, record and field access. |
| 15 | Apply a 10% offer to a fare of 3,000. | The existing formula calculates a saving of 300. Once checkout supports offers, the payable fare should be 2,700. |
| 16 | Use the results and booking form at phone width and with enlarged text. | All fields and controls remain readable and reachable. |

## Record the results

For each case, record the test date, input, expected outcome, actual outcome and pass or fail status. Compare the flight lookup, ticket reference, inventory count and number of emails where applicable. Keep passenger details, org identifiers and inbox captures out of public evidence.

[Return to the project overview](../README.md)
