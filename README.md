# 🤖 Workflow MCP Server - MindX Challenge

> **Submission for:** 3-Day Fresher Engineering Automation Challenge
> **Author:** Le The Phuong Minh

## 📖 Overview

### The Problem

Intern and Fresher Developers often struggle with writing structured Merge Request (MR) titles and descriptions. Consequently, Reviewers have to manually scroll through diffs to understand the context, leading to wasted time and cognitive load.

### The Solution

**Workflow MCP** is an automation tool bridging GitLab and Slack. It acts as a Model Context Protocol (MCP) Server that empowers LLMs (like Claude/Cursor) to:

1.  Analyze code diffs from GitLab.
2.  Auto-generate meaningful MR Titles & Summaries.
3.  Create the MR on behalf of the user.
4.  Notify Reviewers via Slack with a concise summary.

## 🎥 Demo

- **Video Demo:** [Link to my Demo](https://youtu.be/_PbTjLe2WJo)

## 💡 Reflection & Impact

### How this improves my workflow?

1.  **Reduces Friction:** I no longer need to switch context between my IDE, GitLab web interface, and Slack manually.
2.  **Standardization:** Ensures all MRs follow a consistent format with clear summaries, regardless of the developer's seniority.
3.  **Efficiency:** Reduces the time to create an MR from ~5 minutes to seconds, and helps reviewers grasp the context immediately before reading the code.

## 🚀 Features

The server provides a suite of tools for **GitLab and Slack integration**:

### 🦊 GitLab Integration

- **`gitlab_get_branches`**: List all branches in the repository.
- **`gitlab_search_branch_name`**: Search for branches by name.
- **`gitlab_create_mr`**: Create a new Merge Request.
- **`gitlab_create_mr_content`**: Generate a summary Title & Description for a Merge Request by analyzing the diff between two branches (uses AI).
- **`gitlab_check_mr_status`**: Check the status of an MR (with retry logic).

### 💬 Slack Integration

- **`slack_list_channels`**: List available public Slack channels.
- **`slack_send_mr_message`**: Post a formatted notification about a new Merge Request to a specific Slack channel.

## ⚙️ Connect to this MCP Server

The server uses **HTTP headers** to pass configuration per request. This is ideal for secure usage where secrets are passed from the client.

### Required Headers

- **`x-gitlab-token`**: Personal Access Token for GitLab API
- **`x-gitlab-project-id`**: Numeric ID of your GitLab Project
- **`x-gitlab-url`**: Base URL (default: `https://gitlab.com/api/v4`)
- **`x-slack-bot-token`**: Slack Bot User OAuth Token
- **`x-slack-token-id`**: Slack Token ID
- **`x-openrouter-key`**: API Key for AI generation tools

GitLab Personal Access Token can be generated from [here](https://gitlab.com/profile/personal_access_tokens).
Slack Bot User OAuth Token can be generated from [here](https://api.slack.com/apps).

## 🔌 How to Connect (Locally)

Currently this server is only available locally, although I already finished preparations for deploying on Vercel. For now, you can run a local instance of this server by following the steps below:

### 1. Install Dependencies

Run one of the following commands:

```bash
npm install
# or
pnpm install
# or
bun install
```

### 2. Start the Server

Start the development server (default port 3000):

```bash
npm run dev
# or
bun run dev
```

### 3. Connect via MCP Client

Configure your MCP client (like Claude Desktop, Visual Studio Code, Cursor or any Streamable HTTP supporting client of your choice) by adding this to your configuration file (e.g., `mcp_config.json`):

```json
{
  "mcpServers": {
    "workflow-mcp": {
      "serverUrl": "http://localhost:3000/mcp",
      "headers": {
        "x-slack-bot-token": "xxxxx",
        "x-slack-token-id": "xxxxx",
        "x-gitlab-token": "xxxxx",
        "x-gitlab-project-id": "xxxxx",
        "x-gitlab-api-url": "https://gitlab.com/api/v4",
        "x-openrouter-api-key": "xxxxx"
      }
    }
  }
}
```

Please note that each client would have different way to configure the MCP server. Please refer to the documentation of your MCP client for more information.

## Future Work

- [ ] Deploy to a server, like Vercel.
- [ ] Add more tools for GitLab and Slack integration.
- [ ] Add GitHub support.
