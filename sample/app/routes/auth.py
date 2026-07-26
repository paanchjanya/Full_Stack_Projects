from flask import Blueprint, current_app, flash, redirect, render_template, request, url_for
from flask_login import current_user, login_required, login_user, logout_user

from app.utils.validators import validate_registration

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/")
def index():
    if current_user.is_authenticated:
        return redirect(url_for("auth.welcome"))
    return redirect(url_for("auth.login"))


@auth_bp.route("/login", methods=["GET", "POST"])
def login():
    if current_user.is_authenticated:
        return redirect(url_for("auth.welcome"))

    if request.method == "POST":
        identifier = request.form.get("identifier", "").strip().lower()
        password = request.form.get("password", "")

        errors = []
        if not identifier:
            errors.append("Email or username is required.")
        if not password:
            errors.append("Password is required.")

        if errors:
            for error in errors:
                flash(error, "error")
            return render_template("login.html")

        user = current_app.users.find_by_email(identifier)
        if user is None or not current_app.users.verify_password(user, password):
            flash("Invalid email or password.", "error")
            return render_template("login.html")

        login_user(user, remember=True)
        flash(f"Welcome back, {user.first_name}!", "success")
        next_page = request.args.get("next")
        return redirect(next_page or url_for("auth.welcome"))

    return render_template("login.html")


@auth_bp.route("/register", methods=["GET", "POST"])
def register():
    if current_user.is_authenticated:
        return redirect(url_for("auth.welcome"))

    roles = current_app.config["ROLES"]

    if request.method == "POST":
        cleaned, errors = validate_registration(request.form, roles)

        if not errors and current_app.users.email_exists(cleaned["email"]):
            errors.append("An account with this email already exists.")

        if errors:
            for error in errors:
                flash(error, "error")
            return render_template("register.html", roles=roles, form=request.form)

        user = current_app.users.create_user(
            email=cleaned["email"],
            password=cleaned["password"],
            first_name=cleaned["first_name"],
            middle_name=cleaned["middle_name"],
            last_name=cleaned["last_name"],
            age=cleaned["age"],
            role=cleaned["role"],
        )
        login_user(user, remember=True)
        flash("Account created successfully. Welcome!", "success")
        return redirect(url_for("auth.welcome"))

    return render_template("register.html", roles=roles, form={})


@auth_bp.route("/welcome")
@login_required
def welcome():
    return render_template("welcome.html")


@auth_bp.route("/dashboard")
@login_required
def dashboard():
    return redirect(url_for("auth.welcome"))


@auth_bp.route("/logout")
@login_required
def logout():
    logout_user()
    flash("You have been signed out.", "info")
    return redirect(url_for("auth.login"))
