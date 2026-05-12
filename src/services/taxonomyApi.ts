/**
 * WorkersCorner - Taxonomy API Service
 * Cascading dropdown data: Classifications, Industry Types, Professions/Skills
 */

import api from './api';
import {ApiResponse, Taxonomy} from '@types';
import {Classification} from '@constants/classifications';

export interface IndustryType {
  id: string;
  name: string;
  classification: Classification;
}

export interface ProfessionSkill {
  id: string;
  name: string;
  industryTypeId: string;
  label: 'Profession' | 'Skills';
}

const taxonomyApi = {
  /**
   * Get all available classifications
   */
  async getClassifications(): Promise<
    {value: Classification; label: string}[]
  > {
    const response = await api.get<
      ApiResponse<{value: Classification; label: string}[]>
    >('/taxonomy/classifications');
    return response.data.data;
  },

  /**
   * Get industry types for a given classification
   */
  async getIndustryTypes(classification: Classification): Promise<IndustryType[]> {
    const response = await api.get<ApiResponse<IndustryType[]>>(
      '/taxonomy/industry-types',
      {
        params: {classification},
      },
    );
    return response.data.data;
  },

  /**
   * Get profession/skills for a given industry type
   */
  async getProfessionSkills(industryTypeId: string): Promise<ProfessionSkill[]> {
    const response = await api.get<ApiResponse<ProfessionSkill[]>>(
      '/taxonomy/profession-skills',
      {
        params: {industryTypeId},
      },
    );
    return response.data.data;
  },

  /**
   * Get full taxonomy tree (all levels)
   */
  async getTaxonomyTree(): Promise<Taxonomy[]> {
    const response = await api.get<ApiResponse<Taxonomy[]>>('/taxonomy/tree');
    return response.data.data;
  },

  /**
   * Search taxonomies by query string
   */
  async searchTaxonomies(query: string): Promise<Taxonomy[]> {
    const response = await api.get<ApiResponse<Taxonomy[]>>(
      '/taxonomy/search',
      {
        params: {q: query},
      },
    );
    return response.data.data;
  },

  /**
   * Get a single taxonomy by ID
   */
  async getTaxonomyById(id: string): Promise<Taxonomy> {
    const response = await api.get<ApiResponse<Taxonomy>>(`/taxonomy/${id}`);
    return response.data.data;
  },
};

export default taxonomyApi;
