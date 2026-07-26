from flask import Blueprint, current_app, flash, redirect, url_for
from flask_login import login_user

from app.extensions import oauth

oauth_bp = Blueprint("oauth", __name__, url_prefix="/auth")


def init_oauth(app, oauth_client):
    if app.config["GOOGLE_CLIENT_ID"] and app.config["GOOGLE_CLIENT_SECRET"]:
        oauth_client.register(
            name="google",
            client_id=app.config["GOOGLE_CLIENT_ID"],
            client_secret=app.config["GOOGLE_CLIENT_SECRET"],
            server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
            client_kwargs={"scope": "openid email profile"},
        )

    if app.config["GITHUB_CLIENT_ID"] and app.config["GITHUB_CLIENT_SECRET"]:
        oauth_client.register(
            name="github",
            client_id=app.config["GITHUB_CLIENT_ID"],
            client_secret=app.config["GITHUB_CLIENT_SECRET"],
            access_token_url="https://github.com/login/oauth/access_token",
            authorize_url="https://github.com/login/oauth/authorize",
            api_base_url="https://api.github.com/",
            client_kwargs={"scope": "user:email"},
        )

    if app.config["MICROSOFT_CLIENT_ID"] and app.config["MICROSOFT_CLIENT_SECRET"]:
        oauth_client.register(
            name="microsoft",
            client_id=app.config["MICROSOFT_CLIENT_ID"],
            client_secret=app.config["MICROSOFT_CLIENT_SECRET"],
            server_metadata_url="https://login.microsoftonline.com/common/v2.0/.well-known/openid-configuration",
            client_kwargs={"scope": "openid email profile"},
        )


def _oauth_enabled(provider: str) -> bool:
    keys = {
        "google": ("GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"),
        "github": ("GITHUB_CLIENT_ID", "GITHUB_CLIENT_SECRET"),
        "microsoft": ("MICROSOFT_CLIENT_ID", "MICROSOFT_CLIENT_SECRET"),
    }
    id_key, secret_key = keys[provider]
    return bool(current_app.config[id_key] and current_app.config[secret_key])


@oauth_bp.route("/<provider>")
def oauth_login(provider):
    if provider not in ("google", "github", "microsoft"):
        flash("Unknown sign-in provider.", "error")
        return redirect(url_for("auth.login"))

    if not _oauth_enabled(provider):
        flash(f"Sign in with {provider.title()} is not configured yet.", "error")
        return redirect(url_for("auth.login"))

    redirect_uri = url_for("oauth.oauth_callback", provider=provider, _external=True)
    return oauth.create_client(provider).authorize_redirect(redirect_uri)


@oauth_bp.route("/<provider>/callback")
def oauth_callback(provider):
    if provider not in ("google", "github", "microsoft"):
        flash("Unknown sign-in provider.", "error")
        return redirect(url_for("auth.login"))

    if not _oauth_enabled(provider):
        flash(f"Sign in with {provider.title()} is not configured yet.", "error")
        return redirect(url_for("auth.login"))

    client = oauth.create_client(provider)

    try:
        token = client.authorize_access_token()
    except Exception:
        flash("Sign-in was cancelled or failed. Please try again.", "error")
        return redirect(url_for("auth.login"))

    email, first_name, last_name, oauth_id = _extract_profile(provider, client, token)

    if not email:
        flash("Could not retrieve your email from the provider.", "error")
        return redirect(url_for("auth.login"))

    users = current_app.users
    user = users.find_by_oauth(provider, oauth_id)

    if user is None:
        existing = users.find_by_email(email)
        if existing:
            users.link_oauth(existing, provider, oauth_id)
            user = users.find_by_oauth(provider, oauth_id)
        else:
            user = users.create_oauth_user(
                email=email,
                provider=provider,
                oauth_id=oauth_id,
                first_name=first_name or "User",
                last_name=last_name or "",
            )

    login_user(user, remember=True)
    flash(f"Signed in with {provider.title()}. Welcome!", "success")
    return redirect(url_for("auth.welcome"))


def _extract_profile(provider, client, token):
    email = first_name = last_name = oauth_id = None

    if provider == "google":
        user_info = token.get("userinfo") or client.parse_id_token(token)
        email = user_info.get("email")
        first_name = user_info.get("given_name", "")
        last_name = user_info.get("family_name", "")
        oauth_id = user_info.get("sub")

    elif provider == "github":
        resp = client.get("user", token=token)
        profile = resp.json()
        oauth_id = str(profile.get("id"))
        first_name = profile.get("name") or profile.get("login", "")
        last_name = ""

        email = profile.get("email")
        if not email:
            emails_resp = client.get("user/emails", token=token)
            for entry in emails_resp.json():
                if entry.get("primary") and entry.get("verified"):
                    email = entry.get("email")
                    break

    elif provider == "microsoft":
        user_info = token.get("userinfo") or client.parse_id_token(token)
        email = user_info.get("email") or user_info.get("preferred_username")
        first_name = user_info.get("given_name", "")
        last_name = user_info.get("family_name", "")
        oauth_id = user_info.get("sub")

    return email, first_name, last_name, oauth_id
