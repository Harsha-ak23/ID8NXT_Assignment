import { app } from './app';
const port = Number(process.env.PORT || 3001);
app.listen(port, () => console.log(`Service usage API listening on ${port}`));
