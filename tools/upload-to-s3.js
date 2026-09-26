import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize AWS S3 Client
const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || ''
  }
});

const BUCKET_NAME = process.env.AWS_S3_BUCKET_NAME || 'botany-taxonomy-assets';

/**
 * Uploads a local image file to Amazon S3
 * @param {string} localFilePath - Path to local image file
 * @param {string} s3Key - Destination key in S3 bucket (e.g. plants/brugmansia-arborea/flower/IMG_1156.jpg)
 */
export async function uploadFileToS3(localFilePath, s3Key) {
  if (!fs.existsSync(localFilePath)) {
    throw new Error(`File not found: ${localFilePath}`);
  }

  const fileStream = fs.createReadStream(localFilePath);
  const ext = path.extname(localFilePath).toLowerCase();
  const contentType = ext === '.png' ? 'image/png' : 'image/jpeg';

  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: s3Key,
    Body: fileStream,
    ContentType: contentType
  });

  console.log(`📤 Uploading to S3: s3://${BUCKET_NAME}/${s3Key}...`);
  await s3Client.send(command);

  const publicUrl = `https://${BUCKET_NAME}.s3.${process.env.AWS_REGION || 'us-east-1'}.amazonaws.com/${s3Key}`;
  console.log(`✅ Upload complete: ${publicUrl}`);
  return publicUrl;
}

// CLI tool runner
async function main() {
  const localDir = path.join(__dirname, '../public/Brugmansia');
  if (!fs.existsSync(localDir)) {
    console.log('ℹ️ Local images folder not found at public/Brugmansia.');
    return;
  }
  console.log(`🔍 Scanning local images in ${localDir}...`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
