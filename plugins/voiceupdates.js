const { Events } = require('discord.js');
const VoiceActivity = require('../models/voice-activity');
const ClanManager = require('../models/clans-manager');
const GuildConfig = require('../models/guild-config');
const Prime = require('../models/prime-guilds');
const axios = require('axios');

const updateIntervals = new Map();

module.exports = {
  name: Events.VoiceStateUpdate,

  async execute(oldState, newState) {
    const member = newState.member;
    if (!member) return;

    const guildId = member.guild.id;
    const userId = member.id;

    const hasPrime = await checkGuildPrime(guildId);
    if (!hasPrime) return;

    const config = await GuildConfig.findOne({ guildId });
    if (!config || !config.categoryVoiceId) return;

    const joinedVC = !oldState.channelId && newState.channelId;
    const leftVC = oldState.channelId && !newState.channelId;
    const movedVC = oldState.channelId && newState.channelId && oldState.channelId !== newState.channelId;

    if (joinedVC) {
      
      await VoiceActivity.findOneAndUpdate(
        { guildId, userId },
        { 
          voiceStartTime: Date.now(),
          $setOnInsert: { totalSeconds: 0 }
        },
        { upsert: true, new: true }
      );

      await updateVoiceChannelStatus(newState.channel, config.categoryVoiceId);
      await sortCategoryVoiceChannels(newState.guild, config.categoryVoiceId);
      this.startPeriodicUpdates(newState.guild, config.categoryVoiceId);
    }

    if (leftVC) {
      
      const record = await VoiceActivity.findOne({ guildId, userId });
      if (record?.voiceStartTime) {
        const sessionTime = Math.floor((Date.now() - record.voiceStartTime) / 1000);
        
        const total = (record.totalSeconds || 0) + sessionTime;
        
        await VoiceActivity.findOneAndUpdate(
          { guildId, userId },
          { 
            totalSeconds: total, 
            voiceStartTime: null  
          }
        );
      }

      await updateVoiceChannelStatus(oldState.channel, config.categoryVoiceId);
      await sortCategoryVoiceChannels(oldState.guild, config.categoryVoiceId);
    }
    if (movedVC) {
      
      await updateVoiceChannelStatus(oldState.channel, config.categoryVoiceId);
      await updateVoiceChannelStatus(newState.channel, config.categoryVoiceId);
      await sortCategoryVoiceChannels(newState.guild, config.categoryVoiceId);
    }
  },

  async initializeAllGuilds(client) {
    for (const guild of client.guilds.cache.values()) {
      const hasPrime = await checkGuildPrime(guild.id);
      if (!hasPrime) continue;

      const config = await GuildConfig.findOne({ guildId: guild.id });
      if (config?.categoryVoiceId) {
        await sortCategoryVoiceChannels(guild, config.categoryVoiceId);
        this.startPeriodicUpdates(guild, config.categoryVoiceId);
      }
    }
  },

  startPeriodicUpdates(guild, categoryId) {
    if (updateIntervals.has(guild.id)) return;

    const interval = setInterval(async () => {
      try {
        const hasPrime = await checkGuildPrime(guild.id);
        if (!hasPrime) {
          this.stopPeriodicUpdates(guild.id);
          return;
        }

        await updateAllVoiceChannelsInCategory(guild, categoryId);
        await sortCategoryVoiceChannels(guild, categoryId);
      } catch (err) {
        console.error(`Periodic voice update error for ${guild.id}:`, err);
      }
    }, 5000);

    updateIntervals.set(guild.id, interval);
  },

  stopPeriodicUpdates(guildId) {
    const interval = updateIntervals.get(guildId);
    if (interval) {
      clearInterval(interval);
      updateIntervals.delete(guildId);
    }
  },
  
  async updateCurrentVoiceSessions(guild) {
    try {
      const voiceChannels = guild.channels.cache.filter(channel => 
        channel.isVoiceBased() && channel.members.size > 0
      );
      
      for (const channel of voiceChannels.values()) {
        for (const [memberId, member] of channel.members.entries()) {
          const record = await VoiceActivity.findOne({ 
            guildId: guild.id, 
            userId: memberId,
            voiceStartTime: { $ne: null } 
          });
          
          if (record) {
            const now = Date.now();
            const elapsed = Math.floor((now - record.voiceStartTime) / 1000);
            
            await VoiceActivity.findOneAndUpdate(
              { guildId: guild.id, userId: memberId },
              { 
                totalSeconds: (record.totalSeconds || 0) + elapsed,
                voiceStartTime: now 
              }
            );
          }
        }
      }
    } catch (err) {
      console.error(`Error updating voice sessions for ${guild.id}:`, err);
    }
  }
};

async function checkGuildPrime(guildId) {
  try {
    return await Prime.exists({ guildId });
  } catch (err) {
    console.error(`Prime check failed for ${guildId}:`, err);
    return false;
  }
}

async function sortCategoryVoiceChannels(guild, categoryId) {
  const category = guild.channels.cache.get(categoryId);
  if (!category) return;

  const channels = guild.channels.cache
    .filter(c => c.parentId === category.id && c.isVoiceBased())
    .sort((a, b) => b.members.size - a.members.size);

  let position = 0;
  for (const channel of channels.values()) {
    if (channel.position !== position) {
      await channel.setPosition(position);
    }
    position++;
  }
}

async function updateAllVoiceChannelsInCategory(guild, categoryId) {
  const category = guild.channels.cache.get(categoryId);
  if (!category) return;

  const voiceChannels = guild.channels.cache.filter(
    c => c.parentId === category.id && c.isVoiceBased()
  );

  for (const channel of voiceChannels.values()) {
    await updateVoiceChannelStatus(channel, categoryId);
  }
}

async function updateVoiceChannelStatus(channel, targetCategoryId) {
  if (!channel || channel.parentId !== targetCategoryId) return;

  const guildId = channel.guild.id;
  const memberCount = channel.members.size;

  let status = channel.name;

  if (memberCount > 0) {
    status = `${memberCount} ${memberCount === 1 ? 'user' : 'users'} in voice`;
  } else {
    const clan = await ClanManager.findOne({ guildId, voiceChannelId: channel.id });
    if (clan?.name) {
      status = clan.name;
    }
  }

  const url = `https://discord.com/api/v10/channels/${channel.id}/voice-status`;

  try {
    await axios.put(url, { status }, {
      headers: {
        Authorization: `Bot ${process.env.TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
  } catch (err) {
    console.error(`Failed to update status for ${channel.id}:`, err.message);
  }
}