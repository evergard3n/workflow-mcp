import z from "zod";

export const mrTicketSchema = z.object({
  title: z.string().describe("Title of the ticket."),
  description: z
    .object({
      summary: z.string().describe("Summary of the ticket."),
      notableChanges: z
        .array(z.string())
        .describe("Notable changes of the ticket."),
    })
    .describe("Description of the ticket."),
});

export type MRTicket = z.infer<typeof mrTicketSchema>;
