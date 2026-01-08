import {
  GITLAB_PROJECT_ID,
  GITLAB_TOKEN,
  GITLAB_URL,
  OPENROUTER_API_KEY,
  SLACK_BOT_TOKEN,
  SLACK_CHANNEL_ID,
} from "./env";

export interface RequestConfig {
  gitlabToken: string;
  gitlabUrl: string;
  gitlabProjectId: string;
  slackBotToken: string;
  slackChannelId: string;
  openRouterApiKey: string;
}

export function getConfig(headers: Headers): RequestConfig {
  console.log();
  return {
    gitlabToken:
      headers.get("x-gitlab-token") ||
      headers.get("gitlab-token") ||
      GITLAB_TOKEN,
    gitlabUrl:
      headers.get("x-gitlab-url") || headers.get("gitlab-url") || GITLAB_URL,
    gitlabProjectId:
      headers.get("x-gitlab-project-id") ||
      headers.get("gitlab-project-id") ||
      GITLAB_PROJECT_ID,
    slackBotToken:
      headers.get("x-slack-bot-token") ||
      headers.get("slack-bot-token") ||
      SLACK_BOT_TOKEN,
    slackChannelId:
      headers.get("x-slack-token-id") ||
      headers.get("slack-token-id") ||
      SLACK_CHANNEL_ID,
    openRouterApiKey:
      headers.get("x-openrouter-api-key") ||
      headers.get("openrouter-api-key") ||
      OPENROUTER_API_KEY,
  };
}
