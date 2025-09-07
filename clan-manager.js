require('dotenv').config();
const { Collection } = require('discord.js');
const client = require('./client/api');
const loadCommands = require('./mod/commands');
const loadSlashCommands = require('./mod/slashCommands');
const loadEvents = require('./mod/events');
const refreshSlashCommands = require('./plugins/slashCommand');
const connectToDatabase = require('./plugins/slashCommand');
const voiceUpdates = require('./plugins/voiceupdates');


client.commands = new Collection();
client.slashCommands = new Collection();
client.contextMenuCommands = new Collection();
client.on('voiceStateUpdate', (...args) => voiceUpdates.execute(...args));
async function initializeBot() {
    try {
        await loadCommands(client);
        await loadSlashCommands(client);
        await loadEvents(client);
        await refreshSlashCommands(client);
        await connectToDatabase();
        await client.login(process.env.TOKEN);

    } catch (error) {
        console.error('Error during bot initialization:', error);
        process.exit(1);
    }
}

initializeBot();
process.on('SIGINT', () => {
    client.destroy();
    process.exit(0);
});
process.on('SIGTERM', () => {
    client.destroy();
    process.exit(0);
});