const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');
const GuildConfig = require('../../models/guild-config');

module.exports = {
    name: 'renameclan',
    description: 'Rename a specified clan and its associated role',
    async execute(message, args) {
        try {
            const config = await GuildConfig.findOne({ guildId: message.guild.id });
            if (!config) {
                const setup = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})
                    .setDescription('<:info:1406886036344406096>・The clan system has not been set up yet.');
                return message.reply({ embeds: [setup] });
            }

            // Check if a clan ID and new name were provided
            const clanId = args[0]; // The first argument is the clan ID
            const newName = args.slice(1).join(' '); // The rest of the arguments are the new clan name

            if (!clanId || !newName) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})
                    .setDescription('<:info:1406886036344406096>・Please provide the clan ID and the new name for the clan!');
                return message.reply({ embeds: [errorEmbed] });
            }

            // Fetch the clan by ID
            const clan = await ClanManager.findOne({ clanId: clanId, guildId: message.guild.id });

            if (!clan) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})
                    .setDescription('<:info:1406886036344406096>・Clan not found! Please check the clan ID.');
                return message.reply({ embeds: [errorEmbed] });
            }

            // Check if the command user is a leader of the clan
            if (!clan.leaders.includes(message.author.id)) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})
                    .setDescription('<:info:1406886036344406096>・You must be a leader of this clan to rename it!');
                return message.reply({ embeds: [errorEmbed] });
            }

            // Capture the old name before renaming
            const oldName = clan.name;

            // Update the clan name
            clan.name = newName;
            await clan.save();

            // Rename the role associated with the clan
            const role = message.guild.roles.cache.get(clan.roleId);
            if (role) {
                await role.setName(newName)
                    .then(updatedRole => {
                        console.log(`Renamed role to: ${updatedRole.name}`);
                    })
                    .catch(err => {
                        console.error('Error renaming role:', err);
                        const roleErrorEmbed = new EmbedBuilder()
                            .setColor('#571E67')
                            .setDescription('<:info:1406886036344406096>・There was an error renaming the role. The clan name was updated, but the role name could not be changed.');
                        message.reply({ embeds: [roleErrorEmbed] });
                    });
            }

            // Create an embed to confirm the change
            const embed = new EmbedBuilder()
                .setColor('#571E67')
                .setTitle(`Clan Rename ${oldName} → ${newName} <:yes:1406887482984759386>`)
                .addFields(
                    { name: '<:guide:1363940744892649642>・Old Name', value: oldName, inline: true },
                    { name: '<:new:1304057541155881000>・New Name', value: newName, inline: true }
                )
                .setFooter({ text: `Renamed by ${message.author.tag}`, iconURL: message.author.displayAvatarURL() })
                .setTimestamp();

            // Send confirmation message
            message.channel.send({ embeds: [embed] });

        } catch (error) {
            console.error('Error renaming clan:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription('・An error occurred while renaming the clan. Please try again later.');
            message.reply({ embeds: [errorEmbed] });
        }
    }
};
