import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import { listChannels, postMessage } from "../../tools/slackTools";
import {
  queryPersonalMRs,
  getMRDiff,
  queryMRsWithParams,
  summarizeMRDiff,
} from "../../tools/gitlabTools";

// StreamableHttp server
const handler = createMcpHandler(
  async (server) => {
    server.registerTool(
      "echo",
      {
        title: "echo",
        description: "Echo a message",
        inputSchema: z.object({
          message: z.string().min(1).max(100),
        }),
      },
      async ({ message }) => ({
        content: [{ type: "text", text: `Tool echo: ${message}` }],
      })
    );

    server.registerTool(
      "slack_list_channels",
      {
        title: "List Slack Channels",
        description: "List available public Slack channels",
        inputSchema: z.object({
          limit: z.number().optional().default(100),
        }),
      },
      async ({ limit }) => {
        const channels = await listChannels(limit);
        return {
          content: [{ type: "text", text: JSON.stringify(channels, null, 2) }],
        };
      }
    );

    server.registerTool(
      "slack_post_message",
      {
        title: "Post Slack Message",
        description: "Post a message to a Slack channel",
        inputSchema: z.object({
          channel_id: z.string(),
          text: z.string(),
        }),
      },
      async ({ channel_id, text }) => {
        await postMessage(channel_id, text);
        return {
          content: [{ type: "text", text: `Message sent to ${channel_id}` }],
        };
      }
    );

    server.registerTool(
      "gitlab_personal_mrs",
      {
        title: "List Personal GitLab Merge Requests",
        description: "List merge requests assigned to you",
        inputSchema: z.object({
          state: z.string().optional().default("opened"),
        }),
      },
      async ({ state }) => {
        const mrs = await queryPersonalMRs(state);
        return {
          content: [{ type: "text", text: JSON.stringify(mrs, null, 2) }],
        };
      }
    );

    server.registerTool(
      "gitlab_mrs",
      {
        title: "List GitLab Merge Requests",
        description: "List merge requests assigned to you",
        inputSchema: z.object({
          state: z
            .enum(["opened", "closed", "merged", "all"])
            .optional()
            .default("opened"),
          limit: z.number().optional().default(5),
        }),
      },
      async ({ state, limit }) => {
        const mrs = await queryMRsWithParams(state, limit);
        return {
          content: [{ type: "text", text: JSON.stringify(mrs, null, 2) }],
        };
      }
    );

    server.registerTool(
      "gitlab_get_diff",
      {
        title: "Get GitLab Merge Request Diff",
        description: "Get the diff of a specific merge request",
        inputSchema: z.object({
          mr_iid: z.union([z.string(), z.number()]),
        }),
      },
      async ({ mr_iid }) => {
        const diffs = await getMRDiff(mr_iid);
        return {
          content: [{ type: "text", text: JSON.stringify(diffs, null, 2) }],
        };
      }
    );

    server.registerTool(
      "gitlab_summarize_diff",
      {
        title: "Summarize GitLab Merge Request Diff",
        description: "Summarize the changes in a merge request using AI",
        inputSchema: z.object({
          mr_iid: z.union([z.string(), z.number()]),
        }),
      },
      async ({ mr_iid }) => {
        const summary = await summarizeMRDiff(mr_iid);
        return {
          content: [{ type: "text", text: summary }],
        };
      }
    );
  },
  {},
  {
    basePath: "",
    verboseLogs: true,
    maxDuration: 60,
    disableSse: true,
  }
);

export { handler as GET, handler as POST, handler as DELETE };
