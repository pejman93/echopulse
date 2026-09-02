#!/usr/bin/env python3
"""
Setup script for EchoPulse - Interactive Emotional Voice Analysis
"""

from setuptools import setup, find_packages
from pathlib import Path

# Read the README file
readme_file = Path(__file__).parent / "README.md"
long_description = readme_file.read_text(encoding="utf-8") if readme_file.exists() else ""

# Read requirements
requirements_file = Path(__file__).parent / "requirements.txt"
requirements = []
if requirements_file.exists():
    requirements = requirements_file.read_text().splitlines()
    # Filter out comments and empty lines
    requirements = [req.strip() for req in requirements if req.strip() and not req.startswith('#')]

setup(
    name="echopulse",
    version="1.1.0",
    author="EchoPulse contributors",
    description="Interactive Emotional Voice Analysis using AI",
    long_description=long_description,
    long_description_content_type="text/markdown",
    url="https://github.com/pejman93/echopulse",
    package_dir={"": "src"},
    packages=find_packages(where="src"),
    classifiers=[
        "Development Status :: 4 - Beta",
        "Intended Audience :: Developers",
        "Intended Audience :: Science/Research",
        "Topic :: Scientific/Engineering :: Artificial Intelligence",
        "Topic :: Multimedia :: Sound/Audio :: Analysis",
        "License :: OSI Approved :: MIT License",
        "Programming Language :: Python :: 3",
        "Programming Language :: Python :: 3.11",
        "Programming Language :: Python :: 3.12",
        "Programming Language :: Python :: 3.13",
        "Programming Language :: Python :: 3.14",
    ],
    python_requires=">=3.11,<3.15",
    install_requires=requirements,
    extras_require={
        "dev": [
            "pytest>=7.0.0",
            "pytest-cov>=4.0.0",
            "black>=22.0.0",
            "flake8>=4.0.0",
            "mypy>=0.950",
        ],
        "audio": [
            "librosa>=0.10.0",
            "soundfile>=0.12.0",
        ],
    },
    include_package_data=True,
    package_data={
        "hopes_sorrows.web": ["static/**/*", "templates/**/*"],
    },
    zip_safe=False,
    keywords="sentiment analysis, emotion detection, voice analysis, AI, machine learning",
    project_urls={
        "Bug Reports": "https://github.com/pejman93/echopulse/issues",
        "Source": "https://github.com/pejman93/echopulse",
    },
)
