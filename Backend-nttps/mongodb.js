import { MongoClient, GridFSBucket } from "mongodb";

let connection;
export async function getBucket() {
  if (!process.env.MONGO_URI) throw new Error("PDF storage is unavailable");
  if (!connection) {
    const client = new MongoClient(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });
    connection = client.connect().then(() => new GridFSBucket(client.db("tmcam"), { bucketName: "files" }))
      .catch(async error => {
        connection = undefined;
        await client.close();
        throw error;
      });
  }
  return connection;
}
