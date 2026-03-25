import os
import json
import requests
from bs4 import BeautifulSoup
import feedparser
from dotenv import load_dotenv

load_dotenv()

class DavinciScraper:
    def __init__(self):
        self.blog_url = os.getenv("BLOG_URL", "https://blog.naver.com/multistudio_")
        self.website_url = os.getenv("WEBSITE_URL", "http://www.multistudio.co.kr/")
        self.data_dir = "data"

    def scrape_blog_rss(self):
        """네이버 블로그 RSS를 통해 최신 포스팅 수집"""
        rss_url = f"https://rss.blog.naver.com/{self.blog_url.split('/')[-1]}.xml"
        feed = feedparser.parse(rss_url)
        posts = []
        for entry in feed.entries:
            posts.append({
                "title": entry.title,
                "link": entry.link,
                "published": entry.published,
                "summary": entry.summary
            })
        return posts

    def save_data(self, data, filename):
        """수집된 데이터를 JSON으로 저장"""
        filepath = os.path.join(self.data_dir, filename)
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        print(f"Data saved to {filepath}")

if __name__ == "__main__":
    scraper = DavinciScraper()
    print("Scraping blog feed...")
    blog_posts = scraper.scrape_blog_rss()
    scraper.save_data(blog_posts, "blog_data.json")
    print("Scraping finished.")
