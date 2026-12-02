/** Shows an error message, or nothing. */
export default function ErrorText({ message }: { message?: string | null }) {
  return message ? (
    <p role="alert" className="on-scene text-lg text-danger">
      {message}
    </p>
  ) : null;
}
