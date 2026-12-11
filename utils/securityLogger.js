// utils/securityLogger.js
// Security event logging using the Observer (publish-subscribe) pattern with Node's EventEmitter (Lecture 8).
// Other files only PUBLISH an event with logSecurityEvent(); the listener below decides how it is recorded.
// To log somewhere else later, only the listener changes, not the code that raises the events.

const EventEmitter = require('events');

const securityEvents = new EventEmitter();

// Listener (subscriber): prints one line per event with the time it happened
securityEvents.on('security', (event) => {
    console.log(`[SECURITY] ${event.time} ${event.type} ${JSON.stringify(event.details)}`);
});

// Publisher: called from controllers and middleware.
// type examples: LOGIN_FAILED, ACCESS_DENIED, CLIENT_APPROVAL
const logSecurityEvent = (type, details) => {
    securityEvents.emit('security', {
        time: new Date().toISOString(),
        type,
        details
    });
};

module.exports = {
    logSecurityEvent
};
