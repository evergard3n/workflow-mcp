import axios from "axios";
import { GITLAB_TOKEN, GITLAB_URL, GITLAB_PROJECT_ID } from "../helpers/env";
import { generate, generateStructured } from "./openrouterFunction";
import { mrTicketSchema } from "@/helpers/schemas";
import { Branch, MergeRequest } from "@/helpers/interfaces";
import { RequestConfig } from "../helpers/context";

const getClient = (config?: RequestConfig) => {
  return axios.create({
    baseURL: config?.gitlabUrl || GITLAB_URL || "https://gitlab.com/api/v4",
    headers: {
      "PRIVATE-TOKEN": config?.gitlabToken || GITLAB_TOKEN,
    },
  });
};

const getProjectId = (config?: RequestConfig) =>
  config?.gitlabProjectId || GITLAB_PROJECT_ID;

export interface Diff {
  new_path: string;
  diff: string;
}

export async function queryMRsWithParams(
  state: "opened" | "closed" | "merged" | "all",
  limit: number = 5,
  scope: "assigned_to_me" | "created_by_me" | "all" = "assigned_to_me",
  config?: RequestConfig
): Promise<MergeRequest[]> {
  try {
    const client = getClient(config);
    const response = await client.get(
      `/projects/${getProjectId(config)}/merge_requests`,
      {
        params: {
          scope,
          limit,
          state,
        },
      }
    );

    return response.data.map((mr: any) => ({
      iid: mr.iid,
      title: mr.title,
      source_branch: mr.source_branch,
      web_url: mr.web_url,
    }));
  } catch (error) {
    console.error("Error fetching personal MRs:", error);
    throw new Error("Failed to fetch personal merge requests");
  }
}

export async function queryPersonalMRs(
  state: string = "opened",
  limit: number = 5,
  config?: RequestConfig
): Promise<MergeRequest[]> {
  try {
    const client = getClient(config);
    const response = await client.get(
      `/projects/${getProjectId(config)}/merge_requests`,
      {
        params: {
          scope: "assigned_to_me",
          state,
          limit,
        },
      }
    );

    return response.data.map((mr: any) => ({
      iid: mr.iid,
      title: mr.title,
      source_branch: mr.source_branch,
      web_url: mr.web_url,
    }));
  } catch (error) {
    console.error("Error fetching personal MRs:", error);
    throw new Error("Failed to fetch personal merge requests");
  }
}

export async function getMRDiff(
  mrIid: number | string,
  config?: RequestConfig
): Promise<Diff[]> {
  try {
    const client = getClient(config);
    const response = await client.get(
      `/projects/${getProjectId(config)}/merge_requests/${mrIid}/diffs`
    );

    return response.data.map((diff: any) => ({
      new_path: diff.new_path,
      diff: diff.diff,
    }));
  } catch (error) {
    console.error("Error fetching MR diffs:", error);
    throw new Error(`Failed to fetch diffs for MR ${mrIid}.`);
  }
}

export async function summarizeMRDiff(
  jiraTicket: string = "",
  fromBranch: string,
  toBranch: string,
  config?: RequestConfig
): Promise<{ title: string; description: string }> {
  const diffs = await getBranchDiff(fromBranch, toBranch, config);

  if (!diffs || diffs.length === 0) {
    throw new Error(
      `No changes detected between ${fromBranch} and ${toBranch}. The branches might be identical or the source branch is fully merged.`
    );
  }

  const diffString = diffs
    .map((d) => `File: ${d.new_path}\n${d.diff}`)
    .join("\n\n");

  const prompt = `You are a serious and smart Dev assistant. Your task is to write a merge request ticket based on the git diff.
      
      Requirements (MUST FOLLOW):
      1. Language: English, professional but concise (telegraphic style).
      2. Structure:
        - Title: A concise title, less than 50 characters, must convey the impact of the change. You should follow this format: [fix|feature|refactor|docs|style|test|chore] Summary title (Example: [fix] Fix bug login, [feature] Add logout button).
        - Description: Containing 3 parts:
            - Summary: A concise summary of the change, showing the context of the change, what it does, and how it impact the system. You should write about 10 words. 
            - Notable changes: A list of notable changes, at most 5 changes. Only pick changes with the most impact, showing where it is located and what it does. With each change, write about 20 words

      NOTE: ONLY SEND THE CONTENT DEFINED ABOVE, DO NOT SEND ANY ADDITIONAL CONTENT.    
      Diff content:
      ${diffString}`;

  // TODO: Update generateStructured to accept config for OpenRouter key if needed
  // For now pass config logic is implicit or relies on globally available key if OpenRouter function isn't updated
  const generatedTicket = await generateStructured({
    schema: mrTicketSchema,
    prompt,
    apiKey: config?.openRouterApiKey,
  });
  const finalMergeRequest = {
    title: generatedTicket.title,
    description: `
## 📝 Summary
${generatedTicket.description.summary}

${
  jiraTicket &&
  `## 📝 Jira ticket
${jiraTicket}`
}

## 🛠 Notable Changes
${generatedTicket.description.notableChanges.join("\n")}

## ✅ Checklist
- [ ] Self-review code
- [ ] Unit tests updated
- [ ] No breaking changes
`,
  };

  return finalMergeRequest;
}

/**
 * Find the nearest common ancestor (Merge Base)
 */
export async function getMergeBase(
  sourceBranch: string,
  targetBranch: string,
  config?: RequestConfig
) {
  try {
    const client = getClient(config);
    // Manually construct query string to ensure refs[]= literals (avoid encoding brackets)
    const query = `refs[]=${encodeURIComponent(
      sourceBranch
    )}&refs[]=${encodeURIComponent(targetBranch)}`;

    const response = await client.get(
      `/projects/${getProjectId(config)}/repository/merge_base?${query}`
    );

    return response.data.id; // Returns Commit Hash
  } catch (error) {
    console.error("Error finding merge base:", error);
    throw new Error("Failed to find merge base");
  }
}

export async function getBranchDiff(
  sourceBranch: string,
  targetBranch: string,
  config?: RequestConfig
): Promise<Diff[]> {
  try {
    const client = getClient(config);
    // Step 1: Find merge base
    const mergeBaseId = await getMergeBase(sourceBranch, targetBranch, config);

    if (!mergeBaseId) {
      throw new Error(
        "Could not find merge base between branches (unrelated histories?)"
      );
    }

    // Step 2: Compare from Merge Base -> Source Branch Tip
    const response = await client.get(
      `/projects/${getProjectId(config)}/repository/compare`,
      {
        params: {
          from: mergeBaseId,
          to: sourceBranch,
        },
      }
    );

    return response.data.diffs.map((diff: any) => ({
      new_path: diff.new_path,
      diff: diff.diff,
      is_new: diff.new_file,
      is_deleted: diff.deleted_file,
    }));
  } catch (error) {
    console.error("Error fetching branch diff:", error);
    throw new Error(
      `Failed to fetch diff between ${sourceBranch} and ${targetBranch}. Maybe the branch name isn't correct. Run search branch tool to check the correct name.`
    );
  }
}

export async function createMergeRequest(
  sourceBranch: string,
  targetBranch: string,
  title: string,
  description: string = "",
  config?: RequestConfig
): Promise<MergeRequest> {
  try {
    const client = getClient(config);
    const response = await client.post(
      `/projects/${getProjectId(config)}/merge_requests`,
      {
        source_branch: sourceBranch,
        target_branch: targetBranch,
        title,
        description,
      }
    );

    const mr = response.data;
    return {
      iid: mr.iid,
      title: mr.title,
      source_branch: mr.source_branch,
      target_branch: mr.target_branch,
      web_url: mr.web_url,
      author: {
        username: mr.author.username,
      },
    };
  } catch (error) {
    console.error("Error creating MR:", error);
    throw new Error("Failed to create merge request");
  }
}

export async function getMRStatusWithRetry(
  mrIid: number,
  config?: RequestConfig
): Promise<{
  status: string;
  has_conflicts: boolean;
}> {
  const client = getClient(config);
  let retries = 5;
  while (retries > 0) {
    try {
      const response = await client.get(
        `/projects/${getProjectId(config)}/merge_requests/${mrIid}`
      );
      const mr = response.data;
      const status = mr.merge_status;

      if (status !== "checking" && status !== "cannot_be_merged_rechecking") {
        return {
          status,
          has_conflicts: mr.has_conflicts,
        };
      }

      await new Promise((resolve) => setTimeout(resolve, 2000));
      retries--;
    } catch (error) {
      console.error("Error fetching MR status:", error);
      throw new Error(`Failed to check status for MR ${mrIid}`);
    }
  }
  throw new Error(`MR ${mrIid} is stuck in checking state`);
}

export async function getAllBranches(
  config?: RequestConfig
): Promise<Branch[]> {
  try {
    const client = getClient(config);
    const response = await client.get(
      `/projects/${getProjectId(config)}/repository/branches`
    );

    return response.data.map((branch: any) => ({
      name: branch.name,
      merged: branch.merged,
      protected: branch.protected,
      default: branch.default,
      web_url: branch.web_url,
    }));
  } catch (error) {
    console.error("Error fetching branches:", error);
    throw new Error("Failed to fetch branches");
  }
}

export async function searchBranches(
  searchTerm: string,
  config?: RequestConfig
): Promise<Branch[]> {
  try {
    const client = getClient(config);
    const response = await client.get(
      `/projects/${getProjectId(config)}/repository/branches`,
      {
        params: {
          search: searchTerm,
        },
      }
    );

    return response.data.map((branch: any) => ({
      name: branch.name,
      merged: branch.merged,
      protected: branch.protected,
      default: branch.default,
      web_url: branch.web_url,
    }));
  } catch (error) {
    console.error(`Error searching branches for "${searchTerm}":`, error);
    throw new Error(`Failed to search branches for "${searchTerm}"`);
  }
}
