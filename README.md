# Flight Booking for Salesforce

**Swarnava Das** · Salesforce Developer Edition · Lightning Web Components, Apex, SOQL and Salesforce Flow

[**Try flight booking**](https://swarnava-d.github.io/projects/flight-booking/index.html#demo) · [Read the case study (PDF)](https://swarnava-d.github.io/assets/docs/flight-case-study.pdf) · [View my portfolio](https://swarnava-d.github.io/)

A traveller searches for a flight from Delhi to Pune and sees two fares for the same day. The route and date alone cannot tell us which flight the traveller chose.

I built a Lightning Web Component (LWC) that carries the selected flight's record ID from the results table to the booking form. An Apex controller uses that ID to link the new booking to the chosen flight.

**This repository contains a partial Salesforce source export for code review.** The browser demo uses fictional data. It runs without a Salesforce login, sends no email and takes no payment.

## Try the two fares

Select **Delhi to Pune, 25 Dec 2026** in the demo. Choose **Book now** on the second row and check that the form shows Indigo at 6,000. Select **Confirm booking** to see `DEMO-F102`. Try Air India at 3,000 to compare the references. The sample date stays available for repeat visits.

![Salesforce search results for 25 December 2026 show Air India at 3,000 and Indigo at 6,000 for Delhi to Pune](docs/results.webp)

[Search screen](docs/search.webp) · [Air India booking form](docs/booking-form.webp) · [Lightning App Builder](docs/app-builder.webp) · [Confirmation Flow](docs/flow.png)

## Follow a booking through the code

1. **Search.** The [Apex controller](force-app/main/default/classes/FlightsearchController.cls) binds both cities and the departure date in a SOQL query against `Airline__c`.
2. **Select.** Each **Book Now** button in the [template](force-app/main/default/lwc/flightbookingcomponent/flightbookingcomponent.html) carries a flight ID. The [JavaScript handler](force-app/main/default/lwc/flightbookingcomponent/flightbookingcomponent.js) finds that exact record and displays its route, date and price.
3. **Save.** The component passes the selected ID, trip details and passenger inputs to `createBooking`. Apex inserts a `Booking__c` record with the ID in [the flight lookup](force-app/main/default/objects/Booking__c/fields/Airline_Name__c.field-meta.xml).
4. **Confirm.** Salesforce assigns a [ticket number](force-app/main/default/objects/Booking__c/fields/Ticket_Id__c.field-meta.xml) in the format `TKT-{0000}`. The LWC shows a success message. I configured a record-triggered Flow for the customer email. Only the browser demo displays a `DEMO-` reference.

## Data model

I configured 23 custom fields across three objects.

| Object | Fields | Role |
| --- | ---: | --- |
| [Airline](force-app/main/default/objects/Airline__c/) | 10 | Each record represents one dated flight. A formula subtracts tickets booked from passenger capacity. |
| [Booking](force-app/main/default/objects/Booking__c/) | 9 | A lookup links the passenger's booking to the selected flight. An auto-number field supplies the ticket reference. |
| [Offer](force-app/main/default/objects/Offer__c/) | 4 | Each offer belongs to an Airline record through a master-detail relationship. The formula calculates the amount saved. |

## Engineering review

- **Fare and capacity.** Apex currently accepts the fare and route from the form. I would recheck the flight in Apex, include the cabin class and apply eligible offers. The current insert leaves the booked count unchanged. Two requests for the last seat are a key case to test.
- **Repeat submissions.** Two quick confirmations can issue two calls. I would disable the button during a save and prevent duplicate bookings on the server.
- **Search and privacy.** I would fix the assignments to `console.log`, discard late search results and clear passenger fields when the form closes. I would also check record and field access with a restricted user.

## Check the component locally

From the repository root, run the following command with Node.js 22 or later. No packages or Salesforce credentials are needed.

```sh
node checks/handlers.mjs
```

The [script](checks/handlers.mjs) calls the component's JavaScript handlers with mock Apex responses. Its [13 observations](checks/observations.txt) include known defects. A matching run reproduces the current behaviour. It does not render the component or execute Apex or Flow.

The [test plan](docs/test-plan.md) describes 16 proposed scenarios for a Salesforce test org. The included Jest file is a starter template. The export contains no Apex test class or verified coverage report.

## Recreating the app in Salesforce

The [project configuration](sfdx-project.json) points to `force-app` and uses API version 68.0. The export includes the three objects, one Apex controller and one LWC. The screenshots document the Lightning App Page and email Flow. Their XML, app navigation and permission sets are absent.

To reproduce the full app, retrieve or recreate those items in a separate development org. Review access, use a controlled test inbox and create fictional flights and passengers. Validate the search, booking and email together before demonstrating the app.
