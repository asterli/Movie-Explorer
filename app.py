import os
import requests
from flask import Flask, render_template, jsonify, request
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)

TMDB_API_KEY = os.environ.get('TMDB_API_KEY')
YOUTUBE_API_KEY = os.environ.get('YOUTUBE_API_KEY')

TMDB_BASE = 'https://api.themoviedb.org/3'
YOUTUBE_SEARCH = 'https://www.googleapis.com/youtube/v3/search'


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/api/search')
def search():
    query = request.args.get('q', '').strip()
    if not query:
        return jsonify({'error': 'Missing search query'}), 400

    url = f'{TMDB_BASE}/search/movie'
    params = {'query': query, 'api_key': TMDB_API_KEY}
    resp = requests.get(url, params=params)

    if not resp.ok:
        return jsonify({'error': 'TMDB request failed'}), 502

    data = resp.json()
    movies = []
    for m in (data.get('results') or []):
        movies.append({
            'id': m.get('id'),
            'title': m.get('title'),
            'release_year': (m.get('release_date') or '')[:4],
            'rating': m.get('vote_average'),
            'poster_path': m.get('poster_path'),
        })

    return jsonify({'movies': movies})


@app.route('/api/movie/<int:movie_id>')
def movie_detail(movie_id):
    # Fetch movie details + credits from TMDB
    url = f'{TMDB_BASE}/movie/{movie_id}'
    params = {'append_to_response': 'credits', 'api_key': TMDB_API_KEY}
    resp = requests.get(url, params=params)

    if not resp.ok:
        return jsonify({'error': 'TMDB request failed'}), 502

    m = resp.json()

    # Top 5 cast members
    cast = [c['name'] for c in (m.get('credits', {}).get('cast') or [])[:5]]

    # Runtime in hours and minutes
    runtime_mins = m.get('runtime') or 0
    runtime = f"{runtime_mins // 60}h {runtime_mins % 60}m" if runtime_mins else 'N/A'

    # Genres as comma-separated string
    genres = ', '.join(g['name'] for g in (m.get('genres') or []))

    # YouTube trailer
    trailer_id = None
    if YOUTUBE_API_KEY:
        yt_params = {
            'part': 'snippet',
            'q': f"{m.get('title')} official trailer",
            'type': 'video',
            'maxResults': 1,
            'key': YOUTUBE_API_KEY,
        }
        yt_resp = requests.get(YOUTUBE_SEARCH, params=yt_params)
        if yt_resp.ok:
            items = yt_resp.json().get('items') or []
            if items:
                trailer_id = items[0]['id'].get('videoId')

    return jsonify({
        'id': m.get('id'),
        'title': m.get('title'),
        'tagline': m.get('tagline'),
        'overview': m.get('overview'),
        'backdrop_path': m.get('backdrop_path'),
        'poster_path': m.get('poster_path'),
        'rating': m.get('vote_average'),
        'genres': genres,
        'runtime': runtime,
        'cast': cast,
        'trailer_id': trailer_id,
    })


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=8080)
