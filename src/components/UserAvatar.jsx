import { UserRound } from "lucide-react";

export default function UserAvatar({ name = "User", src, className = "" }) {
    return (
        <span className={`user-avatar ${className}`} role="img" aria-label={`${name} profile image`}>
            {src ? <img src={src} alt="" /> : <UserRound aria-hidden="true" />}
        </span>
    );
}
