/** Shows an error message, or nothing. */
export default function ErrorText({ message }: { message?: string | null }) {
  return message ? <p role="alert">{message}</p> : null;
}
