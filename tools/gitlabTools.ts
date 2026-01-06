import axios from "axios";
import { GITLAB_TOKEN, GITLAB_URL, GITLAB_PROJECT_ID } from "../helpers/env";
import { generate } from "./openrouterFunction";

const client = axios.create({
  baseURL: GITLAB_URL || "https://gitlab.com/api/v4",
  headers: {
    "PRIVATE-TOKEN": GITLAB_TOKEN,
  },
});

export interface MergeRequest {
  iid: number;
  title: string;
  source_branch: string;
  web_url: string;
}

export interface Diff {
  new_path: string;
  diff: string;
}

export async function queryMRsWithParams(
  state: "opened" | "closed" | "merged" | "all",
  limit: number = 5
): Promise<MergeRequest[]> {
  try {
    const response = await client.get(
      `/projects/${GITLAB_PROJECT_ID}/merge_requests`,
      {
        params: {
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
  state: string = "opened"
): Promise<MergeRequest[]> {
  try {
    const response = await client.get(
      `/projects/${GITLAB_PROJECT_ID}/merge_requests`,
      {
        params: {
          scope: "assigned_to_me",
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

export async function getMRDiff(mrIid: number | string): Promise<Diff[]> {
  try {
    const response = await client.get(
      `/projects/${GITLAB_PROJECT_ID}/merge_requests/${mrIid}/diffs`
    );

    return response.data.map((diff: any) => ({
      new_path: diff.new_path,
      diff: diff.diff,
    }));
  } catch (error) {
    console.error("Error fetching MR diffs:", error);
    throw new Error(`Failed to fetch diffs for MR ${mrIid}`);
  }
}

export async function summarizeMRDiff(mrIid: number | string): Promise<string> {
  const diffs = await getMRDiff(mrIid);
  const diffString = diffs
    .map((d) => `File: ${d.new_path}\n${d.diff}`)
    .join("\n\n");

  const prompt = `Bạn là một trợ lý Dev thông minh. Nhiệm vụ của bạn là viết một thông báo ngắn gọn gửi lên Slack về Pull Request này dựa trên git diff.
      
      Yêu cầu định dạng (Bắt buộc tuân thủ):
      1. Ngôn ngữ: Tiếng Việt, văn phong chuyên nghiệp nhưng ngắn gọn (telegraphic style).
      2. Độ dài: Tối đa 4-5 dòng. Không liệt kê tên file cụ thể trừ khi cực kỳ cần thiết.
      3. Cấu trúc:
         - Dòng 1: [Emoji loại thay đổi] Tiêu đề tóm tắt (Ví dụ: 🐛 Fix bug login, ✨ Thêm nút Logout).
         - Dòng 2-4: Các gạch đầu dòng tóm tắt thay đổi kỹ thuật (Gộp các thay đổi nhỏ lại).
         - Dòng cuối: ⚠️ Cảnh báo rủi ro (Breaking Change/Migration) nếu có. Đặc biệt cần thiết nếu bạn phát hiện ra trong diff có nội dung bất hợp lý.

      ĐẶC BIỆT QUAN TRỌNG: CHỈ GỬI NỘI DUNG ĐỊNH DẠNG TRÊN, KHÔNG GỬI THÊM NỘI DUNG KHÁC.    
      Nội dung Diff để xử lý:
      ${diffString}`;

  return generate({ prompt });
}
