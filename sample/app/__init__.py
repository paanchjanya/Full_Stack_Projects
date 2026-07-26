import os

from flask import Flask
from pymongo import MongoClient

from app.config import Config
from app.extensions import csrf, login_manager, oauth
from app.models.user import UserRepository
from app.routes.auth import auth_bp
from app.routes.oauth import oauth_bp, init_oauth

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))


def create_app(config_class=Config):
    app = Flask(
        __name__,
        template_folder=os.path.join(BASE_DIR, "templates"),
        static_folder=os.path.join(BASE_DIR, "static"),
    )
    app.config.from_object(config_class)

    client = MongoClient(app.config["MONGODB_URI"])
    app.db = client.get_default_database()
    app.users = UserRepository(app.db)

    login_manager.init_app(app)
    login_manager.login_view = "auth.login"
    login_manager.login_message_category = "info"

    csrf.init_app(app)
    oauth.init_app(app)
    init_oauth(app, oauth)

    @login_manager.user_loader
    def load_user(user_id):
        return app.users.find_by_id(user_id)

    app.register_blueprint(auth_bp)
    app.register_blueprint(oauth_bp)

    return app
