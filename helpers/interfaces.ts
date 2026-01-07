export interface Branch {
  name: string;
  merged: boolean;
  protected: boolean;
  default: boolean;
  web_url: string;
}

export interface MergeRequest {
  iid: number;
  title: string;
  source_branch: string;
  target_branch: string;
  web_url: string;
  author: {
    username: string;
  };
}
