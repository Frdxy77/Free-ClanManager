const { ActivityType } = require('discord.js');

module.exports = {
  name: 'ready',
  once: true,
  async execute(client) {
    client.user.setStatus('idle');
    client.user.setActivity({
      type: 4,
      name: `Fredoxy Clans`,
    });
}
}