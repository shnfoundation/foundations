export interface Message {
  to: string
  subject: string
  text: string
  /** Where a reply goes, such as the visitor who filled in the form. */
  replyTo?: string
}

export type SendResult =
  | { sent: true }
  /** `off`: no email provider. `invalid`: the message is not safe to send. `failed`: try again later. */
  | { sent: false; reason: 'off' | 'invalid' | 'failed' }

export interface EmailAdapter {
  readonly provider: string
  /** Never throws: a form must always be able to tell the visitor what happened. */
  send: (message: Message) => Promise<SendResult>
}
