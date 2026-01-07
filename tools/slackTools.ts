import { WebClient } from "@slack/web-api";
import { SLACK_BOT_TOKEN } from "../helpers/env";
import { MergeRequest } from "@/helpers/interfaces";

const client = new WebClient(SLACK_BOT_TOKEN);

export interface Channel {
  id: string;
  name: string;
}

export async function listChannels(limit: number = 100): Promise<Channel[]> {
  try {
    const result = await client.conversations.list({
      limit,
      types: "public_channel",
      exclude_archived: true,
    });

    if (!result.channels) {
      return [];
    }

    return result.channels
      .filter((c) => c.id && c.name)
      .map((c) => ({
        id: c.id!,
        name: c.name!,
      }));
  } catch (error) {
    console.error("Error fetching channels:", error);
    throw new Error("Failed to list channels");
  }
}

export async function findChannelByName(name: string): Promise<Channel | null> {
  const channels = await listChannels();
  return channels.find((c) => c.name === name) || null;
}

export async function postMessage(
  channelId: string,
  text: string
): Promise<void> {
  try {
    await client.chat.postMessage({
      channel: channelId,
      text: text,
    });
  } catch (error) {
    console.error("Error posting message:", error);
    throw new Error(`Failed to post message to ${channelId}`);
  }
}

export async function sendMergeRequestToSlack({
  mr,
  channel,
}: {
  mr: MergeRequest;
  channel: string;
}) {
  const message = `
    New Merge Request Created: ${mr.title}\n
    By: ${mr.author.username}\n
    Source: ${mr.source_branch} -> Target: ${mr.target_branch}\n
    Link: ${mr.web_url}\n
  `;

  await postMessage(channel, message);
}
