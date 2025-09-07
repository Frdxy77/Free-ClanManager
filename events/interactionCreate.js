const { EmbedBuilder } = require('discord.js');

module.exports = {
    name: 'interactionCreate',
    async execute(interaction, client) {
        try {
            if (interaction.isChatInputCommand()) {
                return await handleSlashCommand(interaction, client);
            }
            if (interaction.isContextMenuCommand()) {
                return await handleContextCommand(interaction, client);
            }

        } catch (error) {
            console.error('Interaction handling error:', error);
            return handleError(interaction, 'An unexpected error occurred.');
        }
    }
};
async function handleSlashCommand(interaction, client) {
    const command = client.commands?.get(interaction.commandName);

    if (!command) {
        const notFoundEmbed = createErrorEmbed(`<:refuser:1363954991676784750> Command **${interaction.commandName}** not found.`);
        return await safeReply(interaction, { embeds: [notFoundEmbed], ephemeral: true });
    }

    try {
        await command.execute(interaction, client);
    } catch (error) {
        console.error(`Error executing slash command ${interaction.commandName}:`, error);
        await handleError(interaction, 'Error executing command.');
    }
}
async function handleContextCommand(interaction, client) {
    const command = client.commands?.get(interaction.commandName);

    if (!command) {
        const notFoundEmbed = createErrorEmbed(`<:refuser:1363954991676784750> Context menu command **${interaction.commandName}** not found.`);
        return await safeReply(interaction, { embeds: [notFoundEmbed], ephemeral: true });
    }

    try {
        const commandType = interaction.isUserContextMenuCommand() ? 'User' : 'Message';
        await command.execute(interaction, client);
    } catch (error) {
        await handleError(interaction, 'Error executing context menu command.');
    }
}

async function handleError(interaction, message) {
    const errorEmbed = new EmbedBuilder()
        .setColor('#571E67')
        .setDescription(message || 'An error occurred. Please try again later.')
        .setFooter({ text: 'If this persists, please contact support.' })
        .setTimestamp();

    return await safeReply(interaction, { embeds: [errorEmbed], ephemeral: true });
}

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor('#571E67')
        .setDescription(description)
        .setTimestamp();
}

async function safeReply(interaction, payload) {
    try {
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp(payload);
        } else {
            await interaction.reply(payload);
        }
    } catch (error) {
        console.error('Error sending reply:', error);
        try {
            await interaction.channel?.send({
                ...payload,
                content: `${interaction.user}, ${payload.content || 'there was an error with the command.'}`
            });
        } catch (fallbackError) {
            console.error('Failed to send fallback message:', fallbackError);
        }
    }
}
