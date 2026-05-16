export interface TranslateTask {
  id: string;
  type: "text" | "annotation" | "title" | "abstract" | "addtonote" | "custom";
  raw: string;
  result: string;
  audio: { text: string; url: string }[];
  service: string;
  candidateServices: string[];
  itemId: number | undefined;
  langfrom?: string;
  langto?: string;
  langfromInferred?: boolean;
  secret?: string;
  status: "waiting" | "processing" | "success" | "fail";
  extraTasks: TranslateTask[] & { extraTasks: [] }[];
  silent?: boolean;
  callerID?: string;
  processed?: boolean;
}

export type TranslateTaskProcessor = (
  data: Required<TranslateTask>,
) => Promise<void> | void;
