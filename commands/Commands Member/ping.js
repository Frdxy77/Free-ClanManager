const { EmbedBuilder } = require('discord.js');

module.exports = {
    name: 'ping',
    description: 'Displays the bot\'s response time and API latency.',
    cooldown: 5,
    userPerms: [],
    botPerms: [],
    async execute(message, args, client) {
        if (!client) {
            return message.reply('Client instance is not available.');
        }

        const startTime = Date.now();
        const apiLatency = client.ws.ping; // Ensure client is properly instantiated

        const tempMessage = await message.channel.send('Pinging...');
        const responseTime = Date.now() - startTime;


        const pingEmbed = new EmbedBuilder()
            .setColor('#571E67')
            .setTitle('My Ping')
            .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
            .addFields(
                { name: 'Response Time', value: `\`\`\`yaml\n${responseTime} ms\`\`\``, inline: true },
                { name: 'API Latency', value: `\`\`\`diff\n${apiLatency} ms\`\`\``, inline: true },
            )
            .setTimestamp();

        await tempMessage.edit({ content: '', embeds: [pingEmbed] });
    }
};
