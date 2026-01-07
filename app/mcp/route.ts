import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import {
  createMergeRequest,
  getAllBranches,
  getMRStatusWithRetry,
  searchBranches,
  summarizeMRDiff,
} from "../../tools/gitlabTools";
import {
  listChannels,
  postMessage,
  sendMergeRequestToSlack,
} from "../../tools/slackTools";
import { getConfig } from "../../helpers/context";

// StreamableHttp server
async function handler(req: Request) {
  const config = getConfig(req.headers);

  const mcpHandler = createMcpHandler(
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
          const channels = await listChannels(limit, config);
          return {
            content: [
              { type: "text", text: JSON.stringify(channels, null, 2) },
            ],
          };
        }
      );

      server.registerTool(
        "slack_send_mr_message",
        {
          title: "Post Slack Message about Merge Request",
          description: "Post a message to a Slack channel",
          inputSchema: z.object({
            channel_id: z.string(),
            mr: z.object({
              iid: z.number(),
              title: z.string(),
              source_branch: z.string(),
              target_branch: z.string(),
              web_url: z.string(),
              author: z.object({
                username: z.string(),
              }),
            }),
          }),
        },
        async ({ channel_id, mr }) => {
          await sendMergeRequestToSlack({ mr, channel: channel_id, config });
          return {
            content: [{ type: "text", text: `Message sent to ${channel_id}` }],
          };
        }
      );

      server.registerTool(
        "gitlab_create_mr_content",
        {
          title: "Create MR Content",
          description: "Prepare Merge Request Content from diff of 2 branches",
          inputSchema: z.object({
            source_branch: z.string(),
            target_branch: z.string(),
            jiraTicket: z.string().optional().default(""),
          }),
          outputSchema: z.object({
            title: z.string(),
            description: z.string(),
          }),
        },
        async ({ source_branch, target_branch, jiraTicket }) => {
          const summary = await summarizeMRDiff(
            jiraTicket,
            source_branch,
            target_branch,
            config
          );

          const textContent = `Title: ${summary.title}\n\nDescription: ${summary.description}`;
          return {
            content: [{ type: "text", text: textContent }],
            structuredContent: {
              title: summary.title,
              description: summary.description,
            },
          };
        }
      );
      server.registerTool(
        "gitlab_search_branch_name",
        {
          title: "Search Branch Name",
          description: "Search for a branch name in the repository",
          inputSchema: z.object({
            name: z.string(),
          }),
        },
        async ({ name }) => {
          const branches = await searchBranches(name, config);
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(branches, null, 2),
              },
            ],
          };
        }
      );

      server.registerTool(
        "gitlab_get_branches",
        {
          title: "Get Branches",
          description: "Get the list of branches",
        },
        async () => {
          const branches = await getAllBranches(config);
          return {
            content: [
              { type: "text", text: JSON.stringify(branches, null, 2) },
            ],
          };
        }
      );

      server.registerTool(
        "gitlab_create_mr",
        {
          title: "Create Merge Request",
          description: "Create a new merge request",
          inputSchema: z.object({
            source_branch: z.string(),
            target_branch: z.string(),
            title: z.string(),
            description: z.string().optional().default(""),
          }),
        },
        async ({ source_branch, target_branch, title, description }) => {
          const mr = await createMergeRequest(
            source_branch,
            target_branch,
            title,
            description,
            config
          );
          return {
            content: [{ type: "text", text: JSON.stringify(mr, null, 2) }],
          };
        }
      );

      server.registerTool(
        "gitlab_check_mr_status",
        {
          title: "Check MR Status",
          description: "Check the status of a merge request with retry",
          inputSchema: z.object({
            mr_iid: z.number(),
          }),
        },
        async ({ mr_iid }) => {
          const status = await getMRStatusWithRetry(mr_iid, config);
          return {
            content: [{ type: "text", text: JSON.stringify(status, null, 2) }],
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

  return mcpHandler(req);
}

export { handler as DELETE, handler as GET, handler as POST };
