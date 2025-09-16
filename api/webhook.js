// ====== 1. IMPORT LIBRARIES ======
// The official Twilio library for sending SMS/WhatsApp messages.
const twilio = require('twilio');
// The official Google Cloud library for connecting to Dialogflow.
const dialogflow = require('@google-cloud/dialogflow');


// ====== 2. CONFIGURE YOUR CLIENTS (Using Environment Variables) ======
// IMPORTANT: Never hardcode your secret keys in the code!
// We will get these values from Vercel's Environment Variables.

// Your unique Dialogflow Project ID.
const DIALOGFLOW_PROJECT_ID = process.env.DIALOGFLOW_PROJECT_ID;

// The JSON credentials for your Google Cloud service account.
// We'll paste the entire JSON file content into an environment variable.
const GOOGLE_CREDENTIALS = JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON);

// Create a Dialogflow session client with the credentials.
const sessionClient = new dialogflow.SessionsClient({
    credentials: {
        client_email: GOOGLE_CREDENTIALS.client_email,
        private_key: GOOGLE_CREDENTIALS.private_key,
    },
});


// ====== 3. THE MAIN FUNCTION (This is what Vercel runs) ======
module.exports = async (req, res) => {
    // Get the user's phone number and message from the Twilio request.
    const userMessage = req.body.Body;
    const userPhoneNumber = req.body.From;

    // Create a unique session ID for this user's conversation.
    const sessionPath = sessionClient.projectAgentSessionPath(DIALOGFLOW_PROJECT_ID, userPhoneNumber);

    // The main request object to send to Dialogflow.
    const request = {
        session: sessionPath,
        queryInput: {
            text: {
                text: userMessage,
                languageCode: 'en-US', // You can enhance this to detect language
            },
        },
    };

    try {
        // Send the user's message to Dialogflow and wait for a response.
        const responses = await sessionClient.detectIntent(request);
        const result = responses[0].queryResult;

        // Get the actual text reply from the Dialogflow agent.
        const dialogflowResponse = result.fulfillmentText;

        // Use the Twilio library to format the response in TwiML.
        const twiml = new twilio.twiml.MessagingResponse();
        twiml.message(dialogflowResponse);

        // Send the TwiML response back to Twilio.
        res.writeHead(200, { 'Content-Type': 'text/xml' });
        res.end(twiml.toString());

    } catch (error) {
        console.error('ERROR:', error);
        // If something goes wrong, send a generic error message to the user.
        const twiml = new twilio.twiml.MessagingResponse();
        twiml.message("Sorry, I'm having trouble right now. Please try again later.");
        res.writeHead(200, { 'Content-Type': 'text/xml' });
        res.end(twiml.toString());
    }
};