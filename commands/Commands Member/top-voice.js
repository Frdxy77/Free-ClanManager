const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');
const GuildConfig = require('../../models/guild-config');
const VoiceActivity = require('../../models/voice-activity');

module.exports = {
    name: 'topvoice',
    description: 'Show the leaderboard of voice channel activity for your clan with total time spent.',
    async execute(message, args) {
        try {
            const guildId = message.guild.id;
            const userId = message.author.id;

            const config = await GuildConfig.findOne({ guildId });
            if (!config) {
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#571E67')
                            .setAuthor({
                                name: message.author.tag,
                                iconURL: message.author.displayAvatarURL({ dynamic: true }),
                                url: 'https://discord.gg/CCPdkGnUDm'
                            })
                            .setDescription('- <:info:1406886036344406096> The clan system has not been set up yet.')
                    ]
                });
            }

            // Get user's clan with proper query
            const userClan = await ClanManager.findOne({
                guildId,
                $or: [
                    { leaders: userId },
                    { coLeaders: userId },
                    { 'members.userId': userId },
                    { members: userId }
                ]
            });

            if (!userClan) {
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#571E67')
                            .setAuthor({
                                name: message.author.tag,
                                iconURL: message.author.displayAvatarURL({ dynamic: true }),
                                url: 'https://discord.gg/CCPdkGnUDm'
                            })
                            .setDescription('- <:info:1406886036344406096> You are not a member of any clan.')
                    ]
                });
            }

            // Extract all member IDs from the clan
            const clanMemberIds = [];
            
            // Add leader IDs
            if (userClan.leaders && Array.isArray(userClan.leaders)) {
                clanMemberIds.push(...userClan.leaders);
            }
            
            // Add co-leader IDs
            if (userClan.coLeaders && Array.isArray(userClan.coLeaders)) {
                clanMemberIds.push(...userClan.coLeaders);
            }
            
            // Add regular member IDs - handle both arrays of strings and arrays of objects
            if (userClan.members) {
                if (Array.isArray(userClan.members)) {
                    userClan.members.forEach(member => {
                        if (typeof member === 'string') {
                            clanMemberIds.push(member);
                        } else if (member && member.userId) {
                            clanMemberIds.push(member.userId);
                        }
                    });
                }
            }

            console.log(`Clan member IDs: ${clanMemberIds.join(', ')}`);

            // First, update any currently active voice sessions
            const voiceChannels = message.guild.channels.cache.filter(c => c.type === 2);
            const activeVoiceMembers = new Set();
            
            for (const channel of voiceChannels.values()) {
                for (const [memberId, member] of channel.members) {
                    activeVoiceMembers.add(memberId);
                    
                    if (clanMemberIds.includes(memberId)) {
                        // Get their current record
                        const record = await VoiceActivity.findOne({ guildId, userId: memberId });
                        
                        if (record && record.voiceStartTime) {
                            const currentTime = Date.now();
                            const sessionSeconds = Math.floor((currentTime - record.voiceStartTime) / 1000);
                            console.log(`Active member ${memberId} current session: ${sessionSeconds} seconds`);
                            
                            // We don't update the database here, just note that they're active
                        }
                    }
                }
            }

            // Get all clan member voice records
            let voiceRecords = await VoiceActivity.find({ 
                guildId,
                userId: { $in: clanMemberIds }
            });
            
            console.log(`Found ${voiceRecords.length} voice records for clan members`);

            // Create a temporary array with updated current session times
            const displayRecords = [];
            
            for (const record of voiceRecords) {
                let totalTime = record.totalSeconds || 0;
                
                // If user is currently in voice, add their current session time
                if (record.voiceStartTime && activeVoiceMembers.has(record.userId)) {
                    const sessionTime = Math.floor((Date.now() - record.voiceStartTime) / 1000);
                    totalTime += sessionTime;
                    console.log(`Adding ${sessionTime}s to ${record.userId}'s total: ${totalTime}s`);
                }
                
                displayRecords.push({
                    userId: record.userId,
                    totalSeconds: totalTime
                });
            }

            // Sort by total time
            displayRecords.sort((a, b) => b.totalSeconds - a.totalSeconds);
            
            // Take top 10
            const topRecords = displayRecords.slice(0, 10);

            // Generate leaderboard
            let description = `# Top Voice Members in ${userClan.name}\n\n`;
            
            for (let i = 0; i < topRecords.length; i++) {
                const record = topRecords[i];
                try {
                    const member = await message.guild.members.fetch(record.userId);
                    const totalSeconds = record.totalSeconds;
                    const hours = Math.floor(totalSeconds / 3600);
                    const minutes = Math.floor((totalSeconds % 3600) / 60);
                    const seconds = totalSeconds % 60;
                    const formattedTime = `${hours} h ${minutes} m ${seconds} s`;
                    description += `• \`#${i + 1}\` <@${member.user.id}> | \`${member.user.id}\` \n\`${formattedTime}\`\n`;
                } catch (error) {
                    console.error(`Could not fetch member ${record.userId}:`, error);
                }
            }

            if (topRecords.length === 0) {
                description += "No voice activity recorded for members in this clan.";
            }

            const guildIcon = message.guild.iconURL() || 'https://cdn.discordapp.com/avatars/1294631533474480139/790d7503db9458f8b52a92485d3b8b39.webp';

            const embed = new EmbedBuilder()
                .setDescription(description)
                .setAuthor({ name: `${userClan.name} - Voice Leaderboard`, iconURL: guildIcon })
                .setThumbnail(guildIcon)
                .setTimestamp()
                .setFooter({text: `Clan ID : ${userClan.clanId || userClan._id}`, iconURL: guildIcon})
                .setColor('#571E67');

            return message.reply({ embeds: [embed] });

        } catch (error) {
            console.error('Error in topvoice command:', error);
            return message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#571E67')
                        .setAuthor({
                            name: message.author.tag,
                            iconURL: message.author.displayAvatarURL({ dynamic: true }),
                            url: 'https://discord.gg/CCPdkGnUDm'
                        })
                        .setDescription('<:info:1406886036344406096>・An error occurred while retrieving the voice channel leaderboard.')
                ]
            });
        }
    }
};