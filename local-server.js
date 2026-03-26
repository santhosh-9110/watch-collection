const app = require("./src/http-app");

const PORT = Number(process.env.PORT) || 5000;

app.listen(PORT, () => {
  console.log(
    `Santhosh's Watch Collection is running on http://localhost:${PORT}`
  );
});
