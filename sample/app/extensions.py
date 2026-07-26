from flask_login import LoginManager
from flask_wtf.csrf import CSRFProtect
from authlib.integrations.flask_client import OAuth

login_manager = LoginManager()
csrf = CSRFProtect()
oauth = OAuth()
