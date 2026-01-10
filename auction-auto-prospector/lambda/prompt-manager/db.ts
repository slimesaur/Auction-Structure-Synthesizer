import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  QueryCommand,
  PutCommand,
  UpdateCommand,
  TransactWriteCommand,
} from "@aws-sdk/lib-dynamodb";
import { randomUUID } from "crypto";
import type {
  PromptVersion,
  PromptVersionRecord,
  VersionListResponse,
} from "../shared/prompt-enhancer-types";

const client = new DynamoDBClient({ region: process.env.AWS_REGION || "us-east-1" });
const docClient = DynamoDBDocumentClient.from(client);

const TABLE_NAME = process.env.PROMPT_TABLE_NAME || "prompt-versions";
const PARTITION_KEY = "PROMPT#extraction";

function toPromptVersion(record: PromptVersionRecord): PromptVersion {
  return {
    versionId: record.versionId,
    versionNumber: record.versionNumber,
    content: record.content,
    description: record.description,
    createdAt: record.createdAt,
    isActive: record.isActive,
  };
}

function formatSortKey(versionNumber: number): string {
  return `VERSION#${String(versionNumber).padStart(6, "0")}`;
}

export async function getActiveVersion(): Promise<PromptVersion | null> {
  const result = await docClient.send(
    new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: "PK = :pk",
      FilterExpression: "isActive = :active",
      ExpressionAttributeValues: {
        ":pk": PARTITION_KEY,
        ":active": true,
      },
    })
  );

  if (!result.Items || result.Items.length === 0) {
    return null;
  }

  return toPromptVersion(result.Items[0] as PromptVersionRecord);
}

export async function listVersions(
  limit = 20,
  offset = 0
): Promise<VersionListResponse> {
  const result = await docClient.send(
    new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: "PK = :pk",
      ExpressionAttributeValues: {
        ":pk": PARTITION_KEY,
      },
      ScanIndexForward: false, // Descending order (newest first)
    })
  );

  const allVersions = (result.Items || []) as PromptVersionRecord[];
  const versions = allVersions
    .slice(offset, offset + limit)
    .map(toPromptVersion);

  return {
    versions,
    total: allVersions.length,
  };
}

export async function getVersionById(
  versionId: string
): Promise<PromptVersion | null> {
  const result = await docClient.send(
    new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: "PK = :pk",
      FilterExpression: "versionId = :vid",
      ExpressionAttributeValues: {
        ":pk": PARTITION_KEY,
        ":vid": versionId,
      },
    })
  );

  if (!result.Items || result.Items.length === 0) {
    return null;
  }

  return toPromptVersion(result.Items[0] as PromptVersionRecord);
}

export async function getVersionByNumber(
  versionNumber: number
): Promise<PromptVersion | null> {
  const result = await docClient.send(
    new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: "PK = :pk AND SK = :sk",
      ExpressionAttributeValues: {
        ":pk": PARTITION_KEY,
        ":sk": formatSortKey(versionNumber),
      },
    })
  );

  if (!result.Items || result.Items.length === 0) {
    return null;
  }

  return toPromptVersion(result.Items[0] as PromptVersionRecord);
}

export async function createVersion(
  content: string,
  description: string
): Promise<PromptVersion> {
  // Get current active version to determine next version number
  const { versions } = await listVersions(1, 0);
  const nextVersionNumber = versions.length > 0 ? versions[0].versionNumber + 1 : 1;

  const newVersion: PromptVersionRecord = {
    PK: PARTITION_KEY,
    SK: formatSortKey(nextVersionNumber),
    versionId: randomUUID(),
    versionNumber: nextVersionNumber,
    content,
    description,
    createdAt: new Date().toISOString(),
    isActive: true,
  };

  // Transaction: create new version as active, deactivate previous active
  const transactItems: Parameters<typeof TransactWriteCommand>[0]["input"]["TransactItems"] = [
    {
      Put: {
        TableName: TABLE_NAME,
        Item: newVersion,
      },
    },
  ];

  // Deactivate previous active version if exists
  if (versions.length > 0 && versions[0].isActive) {
    transactItems.push({
      Update: {
        TableName: TABLE_NAME,
        Key: {
          PK: PARTITION_KEY,
          SK: formatSortKey(versions[0].versionNumber),
        },
        UpdateExpression: "SET isActive = :inactive",
        ExpressionAttributeValues: {
          ":inactive": false,
        },
      },
    });
  }

  await docClient.send(
    new TransactWriteCommand({
      TransactItems: transactItems,
    })
  );

  return toPromptVersion(newVersion);
}

export async function rollbackToVersion(
  versionId: string,
  description?: string
): Promise<PromptVersion> {
  const targetVersion = await getVersionById(versionId);
  if (!targetVersion) {
    throw new Error(`Version not found: ${versionId}`);
  }

  // Create a new version with the old content
  const rollbackDescription =
    description ||
    `Rollback to version ${targetVersion.versionNumber}: ${targetVersion.description}`;

  return createVersion(targetVersion.content, rollbackDescription);
}

export async function seedInitialVersion(content: string): Promise<PromptVersion> {
  // Check if any version exists
  const { versions } = await listVersions(1, 0);
  if (versions.length > 0) {
    throw new Error("Cannot seed: versions already exist");
  }

  const initialVersion: PromptVersionRecord = {
    PK: PARTITION_KEY,
    SK: formatSortKey(1),
    versionId: randomUUID(),
    versionNumber: 1,
    content,
    description: "Initial prompt version",
    createdAt: new Date().toISOString(),
    isActive: true,
  };

  await docClient.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: initialVersion,
    })
  );

  return toPromptVersion(initialVersion);
}
