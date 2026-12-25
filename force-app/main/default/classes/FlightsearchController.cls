public with sharing class FlightsearchController {
    @AuraEnabled(cacheable=true)
    public static list<Airline__c> searchFlights(string departureAirport, string arrivalAirport, Date departureDate)
   {
       return [SELECT Name,City_From__c,City_To__c,Departure_Date__c,Price__c FROM Airline__c 
       WHERE City_From__c = :departureAirport 
       AND City_To__c = :arrivalAirport 
       AND Departure_Date__c = :departureDate];
    }

    @AuraEnabled
    public static void createBooking
    (Id flightId, 
    string Name,
    string Email,
    string Phone, 
    string departureAirport, 
    string arrivalAirport, 
    Date departureDate, 
    decimal price)
    {
        Booking__c newBooking = new Booking__c();
        
        newBooking.Airline_Name__c = flightId;
        newBooking.Name = Name;
        newBooking.Email__c = Email;
        newBooking.Phone_No__c = Phone;
        NewBooking.City_from__c = departureAirport;
        newBooking.City_To__c = arrivalAirport;
        newBooking.Departure_Date__c = departureDate;
        newBooking.Price__c = price;

        try {
            insert newBooking;
        
        } catch (Exception e) {
            throw new AuraHandledException('Error creating booking: ' + e.getMessage());
        }

    }
  
}