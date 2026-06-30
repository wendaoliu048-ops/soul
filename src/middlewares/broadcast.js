const { websocketSubscribers } = require('../websocket');

const broadcast = (req) => {
  const data = req.broadcast;
  const { name: tableName } = req.params;

  const subscribers = websocketSubscribers?.get(tableName);

  if (subscribers) {
    subscribers.forEach(({ ws }) => {
      try {
        ws.send(JSON.stringify(data));
      } catch (error) {
        console.error(
          `Failed to broadcast to subscriber for table ${tableName}:`,
          error.message,
        );
      }
    });
  }
};

module.exports = {
  broadcast,
};
