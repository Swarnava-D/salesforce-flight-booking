// Reproduce the original LWC handler behaviour, including known limitations.
// Run from the project root with Node.js 22+. No Salesforce connection is made.
// Use only a trusted local copy of this component. A VM context is not a sandbox.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as tick } from 'node:timers/promises';
import { runInNewContext } from 'node:vm';

const component = new URL(
  '../force-app/main/default/lwc/flightbookingcomponent/flightbookingcomponent.js',
  import.meta.url
);
const source = readFileSync(component, 'utf8')
  .replace(/^import .*$/gm, '')
  .replace('export default class', 'class');

const flightDate = '2030-12-25';
const flights = ['A', 'B'].map((Id, index) => ({
  Id,
  Name: 'Demo ' + Id,
  City_From__c: 'Delhi',
  City_To__c: 'Pune',
  Departure_Date__c: flightDate,
  Price__c: 3000 * (index + 1)
}));

// Each caller controls when its mock search or save completes.
function queue(requests) {
  return params => new Promise((resolve, reject) => {
    requests.push({ params, resolve, reject });
  });
}

function setup() {
  const searches = [];
  const saves = [];
  const events = [];
  const errors = [];
  const context = {
    console: { log() {}, error: error => errors.push(error) },
    searchFlights: queue(searches),
    createBooking: queue(saves),
    LightningElement: class {
      dispatchEvent(event) { events.push(event); }
    },
    ShowToastEvent: class {
      constructor(options) { Object.assign(this, options); }
    }
  };
  const view = runInNewContext(source + '\nnew Flightbookingcomponent()', context, {
    timeout: 1000
  });
  return { view, searches, saves, events, errors };
}

const input = value => ({ target: { value } });

function choose(view, flightId = 'A') {
  view.handleBookNow({ currentTarget: { dataset: { flightId } } });
}

function fill(view) {
  view.handlename(input('Sample'));
  view.handleemail(input('sample@example.invalid'));
  view.handlephone(input('0000000000'));
}

async function withResults() {
  const state = setup();
  const { view, searches } = state;
  view.handleDepartureAirportChange(input('Delhi'));
  view.handleArrivalAirportChange(input('Pune'));
  view.handleDepartureDateChange(input(flightDate));
  view.handleClick();
  searches[0].resolve(flights);
  await tick();
  return state;
}

let count = 0;
function observed(condition, description) {
  assert.ok(condition, description);
  console.log(++count, description);
}

// Check that the second selection survives the trip from results to save.
{
  const { view, searches, saves, events } = await withResults();
  const query = searches[0].params;
  observed(
    query.departureAirport === 'Delhi' && query.arrivalAirport === 'Pune' &&
      query.departureDate === flightDate && view.flights === flights,
    'Search passes three inputs and stores both returned rows.'
  );
  choose(view, 'B');
  observed(
    view.showModal && view.selectedFlight === flights[1],
    'Second button selects the second row by ID.'
  );
  fill(view);
  view.handleConfirmBooking();
  const booking = saves[0].params;
  observed(
    booking.flightId === 'B' && booking.price === 6000 &&
      booking.Email === 'sample@example.invalid' && !('class' in booking),
    'Request includes selected fare and passenger email, without cabin class.'
  );
  saves[0].resolve();
  await tick();
  observed(
    !view.showModal && events[0].variant === 'success',
    'Resolved save closes modal and dispatches success.'
  );

  // The component overwrites console.log when a search resolves.
  let editError;
  try {
    view.handleDepartureAirportChange(input('Pune'));
  } catch (error) {
    editError = error;
  }
  observed(
    editError?.name === 'TypeError' && view.DepartureAirport === 'Pune',
    'After success, editing a city assigns the value then throws a console.log TypeError in this mock.'
  );
}

// Record what the original component does when requests fail or overlap.
{
  const { view, searches, errors } = await withResults();
  view.handleClick();
  searches[1].reject(new Error('demo'));
  await tick();
  observed(
    view.showFlights && view.flights === flights && errors.length === 1,
    'Failed repeat search retains the previous rows.'
  );
}

{
  const { view, searches } = setup();
  view.handleClick();
  observed(
    view.showFlights && searches.length === 1 && searches[0].params.departureDate === undefined,
    'Blank search calls Apex mock and enables the table before the promise resolves.'
  );
  searches[0].resolve([]);
  await tick();
  observed(
    view.showFlights && view.flights.length === 0,
    'Empty response leaves table enabled with zero rows.'
  );
}

{
  const { view, searches } = setup();
  view.handleDepartureAirportChange(input('Delhi'));
  view.handleClick();
  view.handleDepartureAirportChange(input('Pune'));
  view.handleClick();
  searches[1].resolve([]);
  await tick();
  searches[0].resolve(flights);
  await tick();
  observed(
    view.DepartureAirport === 'Pune' && view.flights === flights,
    'Slower first search replaces newer results.'
  );
}

// The remaining observations capture gaps to address in the next iteration.
{
  const { view, saves } = await withResults();
  choose(view);
  view.handleConfirmBooking();
  observed(
    saves.length === 1 && saves[0].params.Email === undefined,
    'Blank passenger form reaches the booking mock.'
  );
}

{
  const { view, saves, events, errors } = await withResults();
  choose(view);
  fill(view);
  view.handleConfirmBooking();
  view.handleConfirmBooking();
  observed(saves.length === 2, 'Two rapid confirmations issue two calls.');
  for (const request of saves) request.reject(new Error('demo'));
  await tick();
  observed(
    view.showModal && events.length === 0 && errors.length === 2,
    'Rejected saves leave the modal open with console errors and no toast.'
  );
  view.handleModal();
  choose(view, 'B');
  observed(
    view.email === 'sample@example.invalid' && view.name === 'Sample',
    'Close and reopen for another flight retains previous passenger values.'
  );
}
